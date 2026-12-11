<?php
require_once __DIR__ . '/../bootstrap.php';
require_once __DIR__ . '/../bootstrap_aspen.php';

require_once ROOT_DIR . '/sys/Translation/TranslationTerm.php';
require_once ROOT_DIR . '/sys/Translation/Language.php';
require_once ROOT_DIR . '/sys/Translation/Translation.php';
require_once ROOT_DIR . '/sys/CronLogEntry.php';
$cronLogEntry = new CronLogEntry();
$cronLogEntry->startTime = time();
$cronLogEntry->name = 'Updating Community Translations';
$cronLogEntry->insert();

set_time_limit(0);

$allLanguages = new Language();
$languages = array_filter($allLanguages->fetchAll('id'));
$numUpdated = 0;
$allLanguages = null;

global $logger;

foreach($languages as $languageId) {
	$language = new Language();
	$language->id = $languageId;
	if($language->find(true)) {
		if ($language->code != 'en' && $language->code != 'pig' && $language->code != 'ubb') {
			$cronLogEntry->notes .= "<br/>Updating $language->displayNameEnglish";
			$cronLogEntry->update();
			//Loop through all terms to be translated
			$translationTerm = new TranslationTerm();
			$translationTerm->whereAdd('isMetadata = 0');
			$translationTerm->whereAdd('isAdminEnteredData = 0');
			$translationTerm->whereAdd('isPublicFacing = 1 OR isAdminFacing = 1');
			$translationTerm->orderBy('id ASC');
			$translationTerm->find();
			$allTermsToTranslate = [];

			$batchNumber = 0;
			$languageStats = [
				'batches' => 0,
				'failed' => 0,
				'imported' => 0,
				'firstError' => null,
			];
			while ($translationTerm->fetch()) {
				$translation = new Translation();
				$translation->termId = $translationTerm->getId();
				$translation->languageId = $language->id;
				//Needs to be fetched from community if we haven't gotten a translation yet
				if ($translation->find(true)){
					if (!$translation->translated) {
						//The translation has not been done yet.
						$allTermsToTranslate[$translationTerm->getId()] = $translationTerm->getTerm();
						$translation->lastCheckInCommunity = time();
						$translation->update();
					}
				} else {
					//We don't have a translation for this term
					$allTermsToTranslate[$translationTerm->getId()] = $translationTerm->getTerm();
					$translation->lastCheckInCommunity = time();
					$translation->insert();
				}
				$translation->__destruct();
				$translation = null;
				if (count($allTermsToTranslate) > 0 && count($allTermsToTranslate) % 100 == 0) {
					$batchNumber++;
					translateTerms($allTermsToTranslate, $language, $batchNumber, $languageStats);
					$allTermsToTranslate = [];
				}
			}
			$translationTerm->__destruct();
			$translationTerm = null;

			if (count($allTermsToTranslate) > 0) {
				$batchNumber++;
				translateTerms($allTermsToTranslate, $language, $batchNumber, $languageStats);
				$allTermsToTranslate = [];
			}

			$summary = "$language->displayNameEnglish ($language->code): imported {$languageStats['imported']} translations from {$languageStats['batches']} batches";
			if ($languageStats['failed'] > 0) {
				$summary .= ", {$languageStats['failed']} batches failed, first error: {$languageStats['firstError']}";
				$cronLogEntry->numErrors += $languageStats['failed'];
			}
			$numUpdated += $languageStats['imported'];
			echo ("$summary\n");
			ob_flush();
			$cronLogEntry->notes .= '<br/>' . htmlspecialchars($summary);
			$cronLogEntry->update();
		}
	}
	$language = null;
}

$cronLogEntry->notes .= "<br/>Imported a total of " . $numUpdated. " translations";
$cronLogEntry->endTime = time();
$cronLogEntry->update();

global $aspen_db;
$aspen_db = null;

echo ("Finished\n");
ob_flush();

die();


/**
 * Fetches one batch of terms from the community server and stores the translations it returns.
 *
 * @param array $allTermsToTranslate
 * @param Language $language
 * @param int $batchNumber
 * @param array $languageStats Counters for the current language, updated in place
 */
function translateTerms(array $allTermsToTranslate, Language $language, int $batchNumber, array &$languageStats): void {
	$termIds = array_keys($allTermsToTranslate);
	$batchLabel = "$language->code batch $batchNumber (term ids " . $termIds[0] . '-' . end($termIds) . ')';
	echo ("Loading $batchLabel.\n");
	ob_flush();

	$languageStats['batches']++;
	$response = getCommunityTranslations($allTermsToTranslate, $language);
	if ($response['error'] !== null) {
		global $logger;
		$logger->log("updateCommunityTranslations: $batchLabel failed: {$response['error']}", Logger::LOG_ERROR);
		$languageStats['failed']++;
		$languageStats['firstError'] ??= "$batchLabel: {$response['error']}";
		echo ("\tFailed: {$response['error']}\n");
		ob_flush();
		return;
	}

	$numUpdatedThisBatch = 0;
	//Everything that has been translated is returned.  If there is not a translation in the
	//community, that term is not returned.
	if (!empty($response['translations'])) {
		$translatedBatch = $response['translations'];
		foreach ($translatedBatch as $termId => $updatedTranslation) {
			$translation = new Translation();
			$translation->termId = $termId;
			$translation->languageId = $language->id;
			if (!$translation->find(true)) {
				try {
					$translation->translated = 1;
					$translation->translation = $updatedTranslation;
					$translation->update();
					$numUpdatedThisBatch++;
				} catch (Exception $e) {
					// This will happen before last check in community is set.
				}
			} else {
				// Translation already exists
				//Check to see if the term is translated
				if (!$translation->translated) {
					$translation->translated = 1;
					$translation->translation = $updatedTranslation;
					$translation->update();
					$numUpdatedThisBatch++;
				}
			}
			$translation->__destruct();
			$translation = null;
		}
	}
	$languageStats['imported'] += $numUpdatedThisBatch;
	echo ("\tUpdated $numUpdatedThisBatch translations\n");
	ob_flush();
}

/**
 * @param array $terms
 * @param Language $activeLanguage
 * @return array translations keyed by term id, and error (null if the request succeeded)
 */
function getCommunityTranslations(array $terms, Language $activeLanguage): array {
	require_once ROOT_DIR . '/sys/SystemVariables.php';
	$systemVariables = SystemVariables::getSystemVariables();
	$translatedInCommunity = false;
	$translatedTerms = [];
	$error = null;
	if ($systemVariables && !empty($systemVariables->communityContentUrl)) {
		require_once ROOT_DIR . '/sys/CurlWrapper.php';
		$communityContentCurlWrapper = new CurlWrapper();
		$body = [
			'terms' => $terms,
			'languageCode' => $activeLanguage->code,
		];
		$url = $systemVariables->communityContentUrl . '/API/CommunityAPI?method=getDefaultTranslations';
		$response = $communityContentCurlWrapper->curlPostPage($url, $body);
		$httpCode = $communityContentCurlWrapper->getResponseCode();
		if ($response === false) {
			$curlConnection = $communityContentCurlWrapper->curl_connection;
			$error = 'curl error ' . curl_errno($curlConnection) . ': ' . curl_error($curlConnection) . " (HTTP $httpCode)";
		} else {
			$jsonResponse = json_decode($response);
			// Current community servers wrap API responses in "result", older ones return it directly.
			$result = $jsonResponse->result ?? $jsonResponse;
			if ($httpCode != 200 || !is_object($result) || !empty($result->error)) {
				$error = "HTTP $httpCode, unexpected response: " . responseExcerpt($response);
			} elseif (!empty($result->message)) {
				$error = "community server: $result->message";
			} elseif (!empty($result->translations) && $result->success) {
				$translatedInCommunity = true;
				$translatedTerms = $result->translations;
			}
		}
	}
	return [
		'isTranslatedInCommunity' => $translatedInCommunity,
		'translations' => $translatedTerms,
		'error' => $error,
	];
}

function responseExcerpt(string $response): string {
	$response = trim($response);
	if ($response === '') {
		return '(empty body)';
	}
	return mb_strimwidth($response, 0, 200, '...');
}
