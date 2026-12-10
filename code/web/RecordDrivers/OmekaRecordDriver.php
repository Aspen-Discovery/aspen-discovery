<?php

require_once ROOT_DIR . '/RecordDrivers/RecordInterface.php';
require_once ROOT_DIR . '/sys/Omeka/OmekaTitle.php';
require_once ROOT_DIR . '/sys/Omeka/OmekaSetting.php';

class OmekaRecordDriver extends RecordInterface {
	private string $id;
	private ?OmekaTitle $omekaTitle;
	private ?stdClass $omekaRawMetadata = null;
	private ?OmekaSetting $omekaSetting = null;
	private bool $valid;

	public function __construct($recordData) {
		$this->id = (string)$recordData;

		$this->omekaTitle = new OmekaTitle();
		$this->omekaTitle->id = $recordData;
		$titleExists = is_numeric($recordData) && $this->omekaTitle->find(true);
		$this->valid = $titleExists && !$this->omekaTitle->deleted;
		if (!$this->valid) {
			$this->omekaTitle = null;
			return;
		}
		$rawMetadata = json_decode($this->omekaTitle->rawResponse);
		if (!is_object($rawMetadata)) {
			return;
		}
		$this->omekaRawMetadata = $rawMetadata;
	}

	function isValid(): bool {
		return $this->valid;
	}

	public function getModule(): string {
		return 'Omeka';
	}

	public function getRecordType(): string {
		return 'omeka';
	}

	public function getUniqueID(): string {
		return $this->id;
	}

	public function getPermanentId(): string {
		return $this->id;
	}

	private function getSetting(): ?OmekaSetting {
		if ($this->omekaSetting != null) {
			return $this->omekaSetting;
		}
		$setting = new OmekaSetting();
		$setting->id = $this->omekaTitle->settingId;
		if (!$setting->find(true)) {
			return null;
		}
		$this->omekaSetting = $setting;
		return $this->omekaSetting;
	}

	public function getPublicUrl(): ?string {
		$setting = $this->getSetting();
		if ($setting == null) {
			return null;
		}
		$baseUrl = rtrim($setting->baseUrl, '/');
		if ($setting->apiVersion == 'classic') {
			return $baseUrl . '/items/show/' . $this->omekaTitle->omekaId;
		}
		if (empty($setting->siteSlug)) {
			return null;
		}
		return $baseUrl . '/s/' . $setting->siteSlug . '/item/' . $this->omekaTitle->omekaId;
	}

	private static function isClassicResource(object $resource): bool {
		return !isset($resource->{'o:id'});
	}

	private function getFirstLiteralValue(string $property): ?string {
		$values = $this->getAllLiteralValues($property);
		return $values[0] ?? null;
	}

	private function getAllLiteralValues(string $property): array {
		if ($this->omekaRawMetadata == null) {
			return [];
		}
		return self::getAllLiteralValuesFrom($this->omekaRawMetadata, $property);
	}

	private static function getAllLiteralValuesFrom(object $resource, string $property): array {
		if (self::isClassicResource($resource)) {
			return self::splitHtmlValues(self::getClassicElementTexts($resource, $property));
		}
		$literalValues = [];
		$values = $resource->{$property} ?? null;
		$hasNoValues = empty($values) || !is_array($values);
		if ($hasNoValues) {
			return $literalValues;
		}
		foreach ($values as $value) {
			if (empty($value->{'@value'})) {
				continue;
			}
			$literalValues[] = $value->{'@value'};
		}
		return self::splitHtmlValues($literalValues);
	}

	public static function splitHtmlValues(array $values): array {
		$texts = [];
		foreach ($values as $value) {
			foreach (preg_split('~</(?:li|p|div|tr|h[1-6])>|<br\s*/?>~i', $value) as $piece) {
				$text = trim(preg_replace('/\s+/', ' ', strip_tags(html_entity_decode(strip_tags($piece)))));
				if ($text === '') {
					continue;
				}
				$texts[] = $text;
			}
		}
		return $texts;
	}

	private static function getClassicElementTexts(object $resource, string $property): array {
		$elementName = ucfirst(substr($property, strpos($property, ':') + 1));
		$elementTexts = $resource->element_texts ?? null;
		$hasNoElementTexts = empty($elementTexts) || !is_array($elementTexts);
		if ($hasNoElementTexts) {
			return [];
		}
		$texts = [];
		foreach ($elementTexts as $elementText) {
			$isDublinCore = ($elementText->element_set->name ?? '') == 'Dublin Core';
			$matchesElement = strcasecmp($elementText->element->name ?? '', $elementName) == 0;
			$isWantedText = $isDublinCore && $matchesElement && !empty($elementText->text);
			if (!$isWantedText) {
				continue;
			}
			$texts[] = $elementText->text;
		}
		return $texts;
	}

	public function getBookcoverUrl($size = 'small', $absolutePath = false) {
		global $configArray;
		$bookCoverUrl = $absolutePath ? $configArray['Site']['url'] : '';
		return $bookCoverUrl . "/bookcover.php?id={$this->id}&size={$size}&type=omeka";
	}

	function getOmekaBookcoverUrl(): ?string {
		if (empty($this->omekaTitle->thumbnailUrl)) {
			return null;
		}
		return $this->omekaTitle->thumbnailUrl;
	}

	public function getTitle(): string {
		return $this->omekaTitle->title;
	}

	public function getAuthor(): string {
		return $this->getFirstLiteralValue('dcterms:creator') ?? '';
	}

	public function getPrimaryAuthor(): string {
		return $this->getAuthor();
	}

	function getContributors(): array {
		return array_merge($this->getAllLiteralValues('dcterms:creator'), $this->getAllLiteralValues('dcterms:contributor'));
	}

	public function getDescription() {
		return $this->getFirstLiteralValue('dcterms:description') ?? '';
	}

	private function getFormatFromMediaType(): string {
		return self::getFormatForMediaType($this->omekaTitle->mediaType);
	}

	public static function getFormatForMediaType(?string $mediaType): string {
		if (empty($mediaType)) {
			return 'Web Content';
		}
		if (str_starts_with($mediaType, 'image/')) {
			return 'Photo';
		}
		if ($mediaType == 'application/pdf') {
			return 'PDF';
		}
		if (str_starts_with($mediaType, 'audio/')) {
			return 'eAudio';
		}
		if (str_starts_with($mediaType, 'video/')) {
			return 'eVideo';
		}
		return 'Web Content';
	}

	function getFormats(): array {
		return [$this->getFormatFromMediaType()];
	}

	public function getLanguage() {
		$languageValue = $this->getFirstLiteralValue('dcterms:language');
		if ($languageValue == null) {
			return 'English';
		}
		$languageCode = self::getThreeLetterLanguageCode($languageValue);
		$translatedValue = mapValue('language', $languageCode);
		if (!empty($translatedValue)) {
			return $translatedValue;
		}
		return $languageValue;
	}

	public static function getThreeLetterLanguageCode(string $languageValue): string {
		if (strlen($languageValue) == 3) {
			return $languageValue;
		}
		$isTwoLetterCode = strlen($languageValue) == 2;
		$mapName = $isTwoLetterCode ? 'two_to_three_character_language_codes' : 'language_to_three_letter_code';
		$threeLetterCode = mapValue($mapName, $languageValue);
		if (empty($threeLetterCode)) {
			return $languageValue;
		}
		return $threeLetterCode;
	}

	function getPublishers(): array {
		return $this->getAllLiteralValues('dcterms:publisher');
	}

	function getPublicationDates(): array {
		$publicationDates = [];
		$dateValue = $this->getFirstLiteralValue('dcterms:date');
		$hasYear = $dateValue != null && preg_match('/(\d{4})/', $dateValue, $matches);
		if ($hasYear) {
			$publicationDates[] = $matches[1];
		}
		return $publicationDates;
	}

	public function getPublicationDetails(): array {
		$publishers = $this->getPublishers();
		$dates = $this->getPublicationDates();
		$detailCount = max(count($publishers), count($dates));
		$publicationDetails = [];
		for ($i = 0; $i < $detailCount; $i++) {
			$publicationDetails[] = self::formatPublicationDetail($publishers[$i] ?? null, $dates[$i] ?? null);
		}
		return $publicationDetails;
	}

	public static function formatPublicationDetail(?string $publisher, ?string $date): string {
		$parts = array_filter([$publisher, $date], fn($part) => !empty($part));
		return htmlentities(implode(', ', $parts));
	}

	public function getSemanticData(): array {
		global $interface;
		$interface->assign('og_title', $this->getTitle());
		$interface->assign('og_description', strip_tags($this->getDescription()));
		$interface->assign('og_image', $this->getBookcoverUrl('medium', true));
		$interface->assign('og_url', $this->getAbsoluteUrl());
		return [
			[
				'@context' => 'http://schema.org',
				'@type' => 'CreativeWork',
				'name' => $this->getTitle(),
				'creator' => $this->getPrimaryAuthor(),
				'isAccessibleForFree' => true,
				'image' => $this->getBookcoverUrl('medium', true),
				'url' => $this->getPublicUrl() ?? $this->getAbsoluteUrl(),
			],
		];
	}

	function loadSubjects(): void {
		global $interface;
		$interface->assign('subjects', $this->getAllLiteralValues('dcterms:subject'));
	}

	function getStatusSummary(): array {
		return [
			'status' => 'Available Online',
			'available' => true,
			'class' => 'available',
		];
	}
}
