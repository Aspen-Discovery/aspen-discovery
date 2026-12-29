<?php
require_once ROOT_DIR . '/services/API/AbstractAPI.php';

class SystemAPI extends AbstractAPI {
	function launch() : void {
		$method = (isset($_GET['method']) && !is_array($_GET['method'])) ? $_GET['method'] : '';

		//Set Headers
		header('Content-type: application/json');
		//header('Content-type: text/html');
		header('Cache-Control: no-cache, must-revalidate'); // HTTP/1.1
		header('Expires: Mon, 26 Jul 1997 05:00:00 GMT'); // Date in the past

		$this->setLanguage();

		if ($method === 'getLogoFile') {
			$this->$method();
		}else if ($method === 'getTranslation'
			|| $method === 'getTranslationWithValues'
			|| $method === 'getBulkTranslations'
			|| $method === 'getFirebaseMessagingConfig') {// TODO determine if firebase methods need authentication
			//These methods don't need additional authentication, just return the data.
			$result = [
				'result' => $this->$method(),
			];
			$output = json_encode($result);
			echo $output;
			die();
		}

		$this->handleAPIRequestAuto($method, 'system_api');
	}

	/** @noinspection PhpUnused */
	public function getCatalogStatus(): array {
		$results = [
			'success' => true,
			'catalogStatus' => 0,
			'message' => null,
			'api' => [
				'message' => null
			]
		];

		require_once ROOT_DIR . '/sys/SystemVariables.php';
		$systemVariables = SystemVariables::getSystemVariables();
		if ($systemVariables !== false) {
			$results['catalogStatus'] = (int)$systemVariables->catalogStatus;
			if($systemVariables->catalogStatus > 0) {
				$results['message'] = translate(['text'=>$systemVariables->offlineMessage, 'isPublicFacing'=>true]);
				$results['api']['message'] = translate(['text'=>strip_tags($systemVariables->offlineMessage), 'isPublicFacing'=>true]);
			}
		}

		return $results;
	}

	public function getLibraries(): array {
		$return = [
			'success' => true,
			'libraries' => [],
		];
		$library = new Library();
		$library->orderBy('isDefault desc');
		$library->orderBy('displayName');
		$library->find();
		while ($library->fetch()) {
			$return['libraries'][$library->libraryId] = $library->getApiInfo();
		}
		return $return;
	}

	/** @noinspection PhpUnused */
	public function getLibraryInfo(): array {
		if (isset($_REQUEST['id']) && is_numeric($_REQUEST['id'])) {
			$library = new Library();
			$library->libraryId = $_REQUEST['id'];
			if ($library->find(true)) {
				return [
					'success' => true,
					'library' => $library->getApiInfo(),
				];
			} else {
				return [
					'success' => false,
					'message' => 'Library not found',
				];
			}
		} else {
			return [
				'success' => false,
				'message' => 'id not provided',
			];
		}
	}

	/** @noinspection PhpUnused */
	public function getLocationInfo(): array {
		if (isset($_REQUEST['id']) && is_numeric($_REQUEST['id'])) {
			$location = new Location();
			$location->locationId = $_REQUEST['id'];
			if ($location->find(true)) {
				return [
					'success' => true,
					'location' => $location->getApiInfo(),
				];
			} else {
				return [
					'success' => false,
					'message' => 'Location not found',
				];
			}
		} else {
			return [
				'success' => false,
				'message' => 'id not provided',
			];
		}
	}

	/** @noinspection PhpUnused */
	public function getLocations(): array {
		global $library;
		$return = [
			'success' => true,
			'locations' => [],
			'all' => [],
		];
		$systemLocation = new Location();
		if($library) {
			$systemLocation->libraryId = $library->libraryId;
		}
		$systemLocation->showInLocationsAndHoursList = 1;
		$systemLocation->orderBy('isMainBranch DESC, displayName');
		$systemLocation->find();
		while ($systemLocation->fetch()) {
			$return['locations'][$systemLocation->locationId] = $systemLocation->getApiInfo();
		}

		$allLocations = new Location();
		$allLocations->showInLocationsAndHoursList = 1;
		$allLocations->orderBy('isMainBranch DESC, displayName');
		$allLocations->find();
		while ($allLocations->fetch()) {
			$return['all'][$allLocations->locationId] = $allLocations->getApiInfo();
		}

		$userLatitude = $_GET['latitude'] ?? null;
		$userLongitude = $_GET['longitude'] ?? null;
		require_once ROOT_DIR . '/services/API/GreenhouseAPI.php';
		$greenhouseApi = new GreenhouseAPI();
		foreach ([
					 'locations',
					 'all'
				 ] as $locationGroup) {
			foreach ($return[$locationGroup] as &$location) {
				$location['distance'] = null;
				if ($userLongitude && $userLatitude && $location['longitude'] !== 0 && $location['latitude'] !== 0) {
					$location['distance'] = $greenhouseApi->findDistance($userLongitude, $userLatitude, $location['longitude'], $location['latitude'], $location['unit']);
				}
			}
			unset($location);
		}

		return $return;
	}

	/** @noinspection PhpUnused */
	public function getThemeInfo(): array {
		if (isset($_REQUEST['id']) && is_numeric($_REQUEST['id'])) {
			$theme = new Theme();
			$theme->id = $_REQUEST['id'];
			if ($theme->find(true)) {
				return [
					'success' => true,
					'theme' => $theme->getApiInfo(),
				];
			} else {
				return [
					'success' => false,
					'message' => 'Theme not found',
				];
			}
		} else {
			return [
				'success' => false,
				'message' => 'Theme id not provided',
			];
		}
	}

	public function getAspenLiDAThemeInfo(): array {
		if (isset($_REQUEST['id']) && is_numeric($_REQUEST['id'])) {
			require_once ROOT_DIR . '/sys/AspenLiDA/Theme.php';
			$theme = new AspenLiDATheme();
			$theme->id = $_REQUEST['id'];
			if ($theme->find(true)) {
				return [
					'success' => true,
					'theme' => $theme->getApiInfo(),
				];
			} else {
				return [
					'success' => false,
					'message' => 'Theme not found',
				];
			}
		} else {
			return [
				'success' => false,
				'message' => 'Theme id not provided',
			];
		}
	}

	public function getAspenLiDAThemesByLocation(): array {
		$themes = [];
		if (isset($_REQUEST['id']) && is_numeric($_REQUEST['id'])) {
			$location = new Location();
			$location->locationId = $_REQUEST['id'];
			if ($location->find(true)) {
				$temp = $location->getAspenLiDAThemes();
				if (!$location->useLibraryThemesForAspenLiDA || !empty($temp)) {
					$aspenLiDAThemes = $temp;
				} else {
					$aspenLiDAThemes = $location->getParentLibrary()->getAspenLiDAThemes();
				}

				require_once ROOT_DIR . '/sys/AspenLiDA/Theme.php';
				foreach ($aspenLiDAThemes as $aspenLiDATheme) {
					$theme = new AspenLiDATheme();
					$theme->id = $aspenLiDATheme->themeId;
					if ($theme->find(true)) {
						$themes[] = $theme->getApiInfo();
					}
				}

				if (empty($themes)) {
					$webThemes = $location->getThemes();
					if (!$location->useLibraryThemes || !empty($webThemes)) {
						$themes = $webThemes;
					} else {
						$themes = $location->getParentLibrary()->getThemes();
					}
				}

				if (empty($themes)) {
					return [
						'success' => false,
						'message' => 'No themes found for location or parent library',
					];
				}

				return [
					'success' => true,
					'themes' => $themes,
				];
			} else {
				return [
					'success' => false,
					'message' => 'Location not found',
				];
			}
		}

		return [
			'success' => false,
			'message' => 'Location id not provided',
		];
	}

	/** @noinspection PhpUnused */
	public function getAppSettings(): array {
		global $configArray;
		if (isset($_REQUEST['slug'])) {
			require_once ROOT_DIR . '/sys/AspenLiDA/BrandedAppSetting.php';
			$app = new BrandedAppSetting();
			$app->slugName = $_REQUEST['slug'];
			if ($app->find(true)) {
				$settings = [];
				if ($app->logoLogin) {
					$settings['logoLogin'] = $configArray['Site']['url'] . '/files/original/' . $app->logoLogin;
				}

				if ($app->logoSplash) {
					$settings['logoSplash'] = $configArray['Site']['url'] . '/files/original/' . $app->logoSplash;
				}

				if ($app->privacyPolicy) {
					$settings['privacyPolicy'] = $app->privacyPolicy;
				}

				if ($app->autoPickUserHomeLocation) {
					$settings['autoPickUserHomeLocation'] = $app->autoPickUserHomeLocation;
				}

				$settings['useSingleTheme'] = $app->useSingleTheme;
				$settings['overallTheme'] = $app->overallTheme;

				//Check to see if we should use custom loading text

				$settings['loadingMessageType'] = $app->loadingMessageType;
				if ($app->loadingMessageType == 2) {
					//Get a loading message at random
					$loadingMessage = new LiDALoadingMessage();
					$loadingMessage->brandedAppSettingId = $app->id;
					$loadingMessage->orderBy('rand()');
					$loadingMessage->limit(0, 1);
					if ($loadingMessage->find(true)) {
						$settings['loadingMessage'] = $loadingMessage->message;
					}
				}

				return [
					'success' => true,
					'settings' => $settings,
				];
			} else {
				return [
					'success' => false,
					'message' => 'App settings for slug name not found',
				];
			}
		} else {
			return [
				'success' => false,
				'message' => 'Slug name for app not provided',
			];
		}
	}

	/** @noinspection PhpUnused */
	public function getNotificationSettings(): array {
		if (isset($_REQUEST['libraryId'])) {
			$library = new Library();
			$library->libraryId = $_REQUEST['libraryId'];
			if ($library->find(true)) {
				require_once ROOT_DIR . '/sys/AspenLiDA/NotificationSetting.php';
				$notificationSettings = new NotificationSetting();
				$notificationSettings->id = $library->lidaNotificationSettingId;
				if ($notificationSettings->find(true)) {
					$settings['sendTo'] = $notificationSettings->sendTo;
					$settings['notifySavedSearch'] = $notificationSettings->notifySavedSearch;
					$settings['notifyCustom'] = $notificationSettings->notifyCustom;
					$settings['notifyAccount'] = $notificationSettings->notifyAccount;
					return [
						'success' => true,
						'settings' => $settings,
					];
				} else {
					return [
						'success' => false,
						'message' => 'No notification settings found for library',
					];
				}
			} else {
				return [
					'success' => false,
					'message' => 'No library found with provided id',
				];
			}
		} else {
			return [
				'success' => false,
				'message' => 'Must provide a library id',
			];
		}
	}

	/** @noinspection PhpUnused */
	public function getLocationAppSettings(): array {
		if (isset($_REQUEST['locationId'])) {
			$location = new Location();
			$location->locationId = $_REQUEST['locationId'];
			if ($location->find(true)) {
				require_once ROOT_DIR . '/sys/AspenLiDA/LocationSetting.php';
				$appSettings = new LocationSetting();
				$appSettings->id = $location->lidaLocationSettingId;
				if ($appSettings->find(true)) {
					$settings['releaseChannel'] = $appSettings->releaseChannel;
					$settings['enableAccess'] = $appSettings->enableAccess;
					return [
						'success' => true,
						'settings' => $settings,
					];
				} else {
					return [
						'success' => false,
						'message' => 'No app settings found for location',
					];
				}
			} else {
				return [
					'success' => false,
					'message' => 'No location found with provided id',
				];
			}
		} else {
			return [
				'success' => false,
				'message' => 'Must provide a location id',
			];
		}
	}

	/** @noinspection PhpUnused */
	public function getCurrentVersion(): array {
		global $interface;
		$aspenVersion = $interface->getVariable('aspenVersion');
		return [
			'version' => $aspenVersion,
		];
	}

	/**
	 * Gets an array of all available database updates
	 * @oauth false
	 * @token false
	 * @public false
	 *
	 * @return array
	 */
	public function getDatabaseUpdates(): array {
		require_once ROOT_DIR . '/sys/DBMaintenance/library_location_updates.php';
		$library_location_updates = getLibraryLocationUpdates();
		require_once ROOT_DIR . '/sys/DBMaintenance/summon_updates.php';
		$summonUpdates = getSummonUpdates();
		require_once ROOT_DIR . '/sys/DBMaintenance/cloud_library_updates.php';
		$cloudLibraryUpdates = getCloudLibraryUpdates();
		require_once ROOT_DIR . '/sys/DBMaintenance/grapes_web_builder_updates.php';
		$grapesWebBuilderUpdates = getGrapesWebBuilderUpdates();
		require_once ROOT_DIR . '/sys/DBMaintenance/heycentric_updates.php';
		$heycentricUpdates = getHeyCentricUpdates();
		require_once ROOT_DIR . '/sys/DBMaintenance/community_engagement_updates.php';
		$communityEngagementUpdates = getCommunityEngagementUpdates();
		require_once ROOT_DIR . '/sys/DBMaintenance/talpa_updates.php';
		$talpaUpdates = getTalpaUpdates();
		require_once ROOT_DIR . '/sys/DBMaintenance/hoopla_version2_updates.php';
		$hooplaVersion2Updates = getHooplaVersion2Updates();
		require_once ROOT_DIR . '/sys/DBMaintenance/pay360_updates.php';
		$pay360Updates = getPay360Updates();
		require_once ROOT_DIR . '/sys/DBMaintenance/gale_updates.php';
		$galeUpdates = getGaleUpdates();
		require_once ROOT_DIR . '/sys/DBMaintenance/aspen_event_registration_updates.php';
		$aspenEventRegistrationUpdates = getAspenEventRegistrationUpdates();
		require_once ROOT_DIR . '/sys/DBMaintenance/aspen_event_waiting_list_updates.php';
		$aspenEventWaitingListUpdates = getAspenEventWaitingListUpdates();
		require_once ROOT_DIR . '/sys/DBMaintenance/aspen_event_notification_updates.php';
		$aspenEventNotificationUpdates = getAspenEventNotificationUpdates();
		require_once ROOT_DIR . '/sys/DBMaintenance/daily_usage_updates.php';
		$dailyUsageUpdates = getDailyUsageUpdates();

		//having these on separate lines should make merges easier to manage
		$baseUpdates = array_merge(
			$library_location_updates, 
			$summonUpdates, 
			$cloudLibraryUpdates, 
			$grapesWebBuilderUpdates, 
			$communityEngagementUpdates, 
			$talpaUpdates, 
			$heycentricUpdates,
			$hooplaVersion2Updates,
			$pay360Updates,
			$galeUpdates,
			$aspenEventRegistrationUpdates,
			$aspenEventWaitingListUpdates,
			$aspenEventNotificationUpdates,
			$dailyUsageUpdates
		);

		//Get version updates
		require_once ROOT_DIR . '/sys/Utils/StringUtils.php';
		$versionUpdates = scandir(ROOT_DIR . '/sys/DBMaintenance/version_updates', SCANDIR_SORT_ASCENDING);
		foreach ($versionUpdates as $updateFile) {
			if (is_file(ROOT_DIR . '/sys/DBMaintenance/version_updates/' . $updateFile)) {
				if (StringUtils::endsWith($updateFile, '.php')) {
					include_once ROOT_DIR . "/sys/DBMaintenance/version_updates/$updateFile";
					$version = substr($updateFile, 0, strrpos($updateFile, '.'));
					$updateFunction = 'getUpdates' . str_replace('.', '_', $version);
					$updates = $updateFunction();
					$baseUpdates = array_merge($baseUpdates, $updates);
				}
			}
		}

		//Get Plugin Updates
		global $plugins;
		if (!empty($plugins)) {
			foreach ($plugins as $plugin) {
				$baseUpdates = array_merge($baseUpdates, $plugin->getDatabaseUpdates());
			}
		}

		return $baseUpdates;
	}

	/**
	 * Returns whether there are pending updates for the system
	 *
	 * @oauth false
	 * @token false
	 * @public false
	 * @return bool
	 */
	public function hasPendingDatabaseUpdates() : bool {
		$availableUpdates = $this->getPendingDatabaseUpdates();
		return count($availableUpdates) > 0;
	}

	/**
	 * Returns a list of database updates that have not been run.
	 *
	 * @oauth false
	 * @token false
	 * @public false
	 * @return array
	 */
	public function getPendingDatabaseUpdates() : array {
		$availableUpdates = $this->getDatabaseUpdates();
		$availableUpdates = $this->checkWhichUpdatesHaveRun($availableUpdates);
		return array_filter($availableUpdates, function ($update) {
			return !$update['alreadyRun'];
		});
	}

	/**
	 * Runs a specific database update
	 * @oauth false
	 * @token false
	 * @public false
	 * @param $availableUpdates - An array of all available updates
	 * @param $updateName - The name of the update to run
	 * @return array
	 */
	public function runDatabaseUpdate(&$availableUpdates, $updateName) : array {
		if ($availableUpdates == null) {
			$availableUpdates = $this->getDatabaseUpdates();
		}
		if (isset($availableUpdates[$updateName])) {
			$updateToRun = $availableUpdates[$updateName];
			$sqlStatements = $updateToRun['sql'];
			$updateOk = true;
			foreach ($sqlStatements as $sql) {
				//Give enough time for long queries to run

				if (method_exists($this, $sql)) {
					$this->$sql($updateToRun);
				} elseif (function_exists($sql)) {
					$sql($updateToRun);
					$updateOk = !isset($updateToRun['success']) || $updateToRun['success'];
				} else {
					if (!$this->runSQLStatement($updateToRun, $sql)) {
						$updateOk = false;
						break;
					}
				}
			}
			if ($updateOk) {
				$this->markUpdateAsRun($updateName);
			}
			$availableUpdates[$updateName] = $updateToRun;
			return [
				'success' => $updateOk,
				'message' => empty($updateToRun['status']) ? 'Status not returned' : $updateToRun['status'],
			];
		} else {
			return [
				'success' => false,
				'message' => 'Could not find update to run',
			];
		}
	}

	/**
	 * Runs a sql statement for a database update
	 *
	 * @oauth false
	 * @token false
	 * @public false
	 * @param $update - Information about the update to be run
	 * @param $sql - The specific SQL statement to run
	 * @return bool
	 */
	private function runSQLStatement(&$update, $sql) : bool {
		global $aspen_db;
		set_time_limit(500);
		$updateOk = true;
		try {
			$aspen_db->query($sql);
			if (!isset($update['status'])) {
				$update['success'] = true;
				$update['status'] = translate([
					'text' => 'Update succeeded',
					'isAdminFacing' => true,
				]);
			}
		} catch (PDOException $e) {
			$update['success'] = false;
			if (isset($update['continueOnError']) && $update['continueOnError']) {
				/** @noinspection PhpConditionAlreadyCheckedInspection */
				if (!isset($update['status'])) {
					$update['status'] = '';
				}
				$update['status'] .= '<br/><strong>' . $sql . '</strong><br/>Warning: ' . $e;
			} else {
				$update['status'] = '<br/><strong>' . $sql . '</strong><br/>Update failed: ' . $e;
				$updateOk = false;
			}
		}

		return $updateOk;
	}

	/**
	 * Updates that an update has been run within the database.
	 *
	 * @oauth false
	 * @token false
	 * @public false
	 * @param $update_key - The name of the update that was run
	 * @return void
	 */
	private function markUpdateAsRun($update_key) : void {
		global $aspen_db;
		$result = $aspen_db->query("SELECT * from db_update where update_key = " . $aspen_db->quote($update_key));
		if ($result->rowCount()) {
			//Update the existing value
			$aspen_db->query("UPDATE db_update SET date_run = CURRENT_TIMESTAMP WHERE update_key = " . $aspen_db->quote($update_key));
		} else {
			$aspen_db->query("INSERT INTO db_update (update_key) VALUES (" . $aspen_db->quote($update_key) . ")");
		}
	}

	/**
	 * Runs all pending database updates
	 *
	 * @return array
	 */
	public function runPendingDatabaseUpdates() : array {
		$pendingUpdates = $this->getPendingDatabaseUpdates();
		$numRun = 0;
		$numFailed = 0;
		$errors = '';
		foreach ($pendingUpdates as $key => $pendingUpdate) {
			$numRun++;
			$this->runDatabaseUpdate($pendingUpdates, $key);
			if (!$pendingUpdates[$key]['success']) {
				$numFailed++;
				$errors .= $pendingUpdates[$key]['title'] . '<br/>' . $pendingUpdates[$key]['status'] . '<br/>';
			}
		}

		// make sure full nightly index is set to run after completing db updates
		require_once ROOT_DIR . '/sys/SystemVariables.php';
		SystemVariables::forceNightlyIndex('System API DB Updates');

		$this->updateAdminPropertiesSearchIndex();

		if ($numFailed == 0) {
			return [
				'success' => true,
				'message' => $numRun . " updates ran successfully",
			];
		} else {
			return [
				'success' => false,
				'message' => $numFailed . " of " . $numRun . " updates ran successfully<br/>" . $errors,
			];
		}
	}

	public function updateCssForAllThemes() : array {
		Theme::updateCssForAllThemes();
		return [
			'success' => true,
			'message' => "Updated CSS for All Themes",
		];
	}

	/**
	 * Returns a list of updates that have been run. Not for use within APIs
	 *
	 * @param array $availableUpdates
	 * @oauth false
	 * @token false
	 * @public false
	 *
	 * @return mixed
	 */
	public function checkWhichUpdatesHaveRun(array $availableUpdates) : array {
		global $aspen_db;
		foreach ($availableUpdates as $key => $update) {
			$update['alreadyRun'] = false;
			$result = $aspen_db->query("SELECT * from db_update where update_key = " . $aspen_db->quote($key));
			if ($result !== false && $result->rowCount() > 0) {
				$update['alreadyRun'] = true;
			}
			$availableUpdates[$key] = $update;
		}
		return $availableUpdates;
	}

	function doesKeyFileExist() : bool {
		global $serverName;
		$passkeyFile = ROOT_DIR . "/../../sites/$serverName/conf/passkey";
		if (!file_exists($passkeyFile)) {
			return false;
		} else {
			return true;
		}
	}

	public function displayAdminAlert(): bool {
		if (UserAccount::isLoggedIn()) {
			if (UserAccount::getActiveUserObj()->isAspenAdminUser()) {
				return true;
			}
		}
		return false;
	}

	/** @noinspection PhpUnused */
	public function getLogoFile() : void {
		if (isset($_REQUEST['type'])) {
			global $configArray;
			$type = strip_tags($_REQUEST['type']);

			require_once ROOT_DIR . '/sys/Theming/Theme.php';
			$theme = new Theme();
			if (isset($_REQUEST['themeId'])) {
				$theme->id = $_REQUEST['themeId'];
				if (!$theme->find(true)) {
					die();
				}
			}

			require_once ROOT_DIR . '/sys/AspenLiDA/BrandedAppSetting.php';
			$app = new BrandedAppSetting();
			if (isset($_REQUEST['slug'])) {
				$app->slugName = $_REQUEST['slug'];
				if (!$app->find(true)) {
					die();
				}
			}

			$dataPath = $configArray['Site']['local'] . '/files/original/';

			if ($type === "logo") {
				$fileName = $theme->logoName;
			} elseif ($type === "favicon") {
				$fileName = $theme->favicon;
			} elseif ($type === "footerLogo") {
				$fileName = $theme->footerLogo;
			} elseif ($type === "logoApp") {
				$fileName = $theme->logoApp;
			} elseif ($type === "headerLogoApp") {
				$fileName = $theme->headerLogoApp;
			} elseif ($type === "appSplash") {
				$fileName = $app->logoSplash;
			} elseif ($type === "appLogin") {
				$fileName = $app->logoLogin;
			} elseif ($type === "appIcon" || $type === "appIconApple") {
				$fileName = $app->logoAppIcon;
			} elseif ($type === "appIconAndroid") {
				//Fall back to the app icon if an android-specific icon isn't provided
				$fileName = $app->logoAppIconAndroid ?? $app->logoAppIcon;
			} elseif ($type === "appNotification") {
				$fileName = $app->logoNotification;
			} else {
				die();
			}

			$fullPath = $dataPath . $fileName;
			$extension = pathinfo($fileName, PATHINFO_EXTENSION);

			if (@fopen($fullPath, 'r')) {
				set_time_limit(300);
				$chunkSize = 2 * (1024 * 1024);

				$size = intval(sprintf("%u", filesize($fullPath)));

				if ($extension == 'svg') {
					header('Content-Type: image/svg+xml');
				} else {
					header('Content-Type: image/png');
				}
				header('Content-Transfer-Encoding: binary');
				header('Content-Length: ' . $size);

				if ($size > $chunkSize) {
					$handle = fopen($fullPath, 'rb');

					while (!feof($handle)) {
						set_time_limit(300);
						print(@fread($handle, $chunkSize));

						ob_flush();
						flush();
					}

					fclose($handle);
				} else {
					readfile($fullPath);
				}

				die();
			}
		}
	}


	/** @noinspection PhpUnused */
	function getTranslation() : array {
		if (isset($_REQUEST['term'])) {
			$terms[] = $_REQUEST['term'];
		} elseif (isset($_REQUEST['terms'])) {
			if (is_array($_REQUEST['terms'])) {
				$terms = $_REQUEST['terms'];
			} else {
				$terms[] = $_REQUEST['term'];
			}
		} else {
			return [
				'success' => false,
				'message' => 'Please provide at least one term to translate.',
			];
		}

		if (isset($_REQUEST['language'])) {
			$language = new Language();
			$language->code = $_REQUEST['language'];
			if ($language->find(true)) {
				global $activeLanguage;
				$activeLanguage = $language;
			} else {
				return [
					'success' => false,
					'message' => 'Invalid language provided.',
				];
			}
		} else {
			return [
				'success' => false,
				'message' => 'Please provide the language to translate the term into.',
			];
		}

		$fromLiDA = $this->checkIfLiDA() && $this->grantTokenAccess();

		$response = [
			'success' => true,
		];
		/** @var Translator $translator */ global $translator;
		foreach ($terms as $term) {
			$translatedTerm = $translator->translate($term, $term, [], true, true, false, false, false, false, false, $fromLiDA);
			$translatedTerm = html_entity_decode($translatedTerm);
			$translatedTerm = strip_tags($translatedTerm);
			$response[$_REQUEST['language']][$term] = trim($translatedTerm);
		}
		return $response;
	}

	/** @noinspection PhpUnused */
	function getTranslationWithValues() : array {
		if (isset($_REQUEST['term'])) {
			$term = $_REQUEST['term'];
		} else {
			return [
				'success' => false,
				'message' => 'Please provide at least one term to translate.',
			];
		}

		if (isset($_REQUEST['values'])) {
			if (is_array($_REQUEST['values'])) {
				$givenValues = $_REQUEST['values'];
			} else {
				$givenValues[] = $_REQUEST['values'];
			}
		} else {
			return [
				'success' => false,
				'message' => 'Please provide at least one value to translate with the term.',
			];
		}

		if (isset($_REQUEST['language'])) {
			$language = new Language();
			$language->code = $_REQUEST['language'];
			if ($language->find(true)) {
				global $activeLanguage;
				$activeLanguage = $language;
			} else {
				return [
					'success' => false,
					'message' => 'Invalid language code provided.',
				];
			}
		} else {
			return [
				'success' => false,
				'message' => 'Please provide a language code to translate to.',
			];
		}

		if (is_array($givenValues)) {
			$num = 1;
			$values = [];
			foreach ($givenValues as $value) {
				if (is_array($value)) {
					$values[$num] = $value[0];
				} else {
					$values[$num] = $value;
				}
				$num++;
			}
		} else {
			$values = $givenValues;
		}

		$fromLiDA = $this->checkIfLiDA() && $this->grantTokenAccess();

		/** @var Translator $translator */ global $translator;
		$translatedTerm = $translator->translate($term, $term, $values, true, true, false, false, false, false, false, $fromLiDA);
		$translatedTerm = html_entity_decode($translatedTerm);
		$translatedTerm = strip_tags($translatedTerm);
		return [
			'success' => true,
			'translation' => [
				$term => trim($translatedTerm)
			],
		];
	}

	/** @noinspection PhpUnused */
	function getBulkTranslations(): array {
		global $timer;
		global $logger;
		if (isset($_REQUEST['language'])) {
			$language = new Language();
			$language->code = $_REQUEST['language'];
			if ($language->find(true)) {
				global $activeLanguage;
				$activeLanguage = $language;
			} else {
				return [
					'success' => false,
					'message' => 'Invalid language code provided.',
				];
			}
			$terms = null;
			if (isset($_REQUEST['terms'])) {
				$terms['terms'] = $_REQUEST['terms'];
			} else {
				$data = file_get_contents('php://input');
				$terms = json_decode($data, true);
			}
			if (!empty($terms) && !empty($terms['terms'])) {
				$fromLiDA = $this->checkIfLiDA() && $this->grantTokenAccess();

				$logger->log("Preparing to translate " . count($terms['terms']), Logger::LOG_DEBUG);
				$translatedTerms = [];
				/** @var Translator $translator */ global $translator;
				foreach ($terms['terms'] as $key => $term) {
					$translatedTerm = $translator->translate($term, $term, [], true, true, false, false, false, false, false, $fromLiDA);
					$translatedTerm = html_entity_decode($translatedTerm);
					$translatedTerm = strip_tags($translatedTerm);
					$translatedTerms[$key] = trim($translatedTerm);
				}
				$timer->logTime("Finished translating terms");
				return [
					'success' => true,
					$_REQUEST['language'] => $translatedTerms,
				];
			} else {
				return [
					'success' => false,
					'message' => 'Please provide terms as JSON data',
				];
			}
		} else {
			return [
				'success' => false,
				'message' => 'Please provide a language code to translate to.',
			];
		}
	}

	/** @noinspection PhpUnused */
	function getLanguages() : array {
		$validLanguages = [];
		require_once ROOT_DIR . '/sys/Translation/Language.php';
		$validLanguage = new Language();
		$validLanguage->orderBy(["weight", "displayName"]);
		$validLanguage->find();
		while ($validLanguage->fetch()) {
			if (!$validLanguage->displayToTranslatorsOnly) {
				$validLanguages[$validLanguage->code]['weight'] = (int)$validLanguage->weight;
				$validLanguages[$validLanguage->code]['id'] = (int)$validLanguage->id;
				$validLanguages[$validLanguage->code]['code'] = $validLanguage->code;
				$validLanguages[$validLanguage->code]['displayName'] = $validLanguage->displayName;
				$validLanguages[$validLanguage->code]['displayNameEnglish'] = $validLanguage->displayNameEnglish;
			}
		}

		return [
			'success' => true,
			'languages' => $validLanguages,
		];
	}


	/** @noinspection PhpUnused */
	function getVdxForm() : array {
		return [
			'success' => false,
			'title' => 'Error',
			'message' => 'This method is no longer available',
		];
	}

	/** @noinspection PhpUnused */
	function getLocalIllForm(): array {
		$result = [
			'success' => false,
			'title' => 'Error',
			'message' => 'Unable to load Local ILL form',
		];

		require_once ROOT_DIR . '/sys/InterLibraryLoan/LocalIllForm.php';

		if (isset($_REQUEST['formId'])) {
			$formId = $_REQUEST['formId'];
		} else {
			return [
				'success' => false,
				'title' => translate([
					'text' => 'Invalid Configuration',
					'isPublicFacing' => true,
				]),
				'message' => translate([
					'text' => 'A LocalIll form id was not given.',
					'isPublicFacing' => true,
				]),
			];
		}

		$localIllForm = new LocalIllForm();
		$localIllForm->id = $formId;
		if ($localIllForm->find(true)) {
			$localIllFormFields = $localIllForm->getFormFieldsForApi();
			$result = [
				'success' => true,
				'title' => translate([
					'text' => 'Request Title',
					'isPublicFacing' => true,
				]),
				'message' => '',
				'buttonLabel' => translate([
					'text' => 'Place Request',
					'isPublicFacing' => true,
				]),
				'buttonLabelProcessing' => translate([
					'text' => 'Placing Request',
					'isPublicFacing' => true,
				]),
				'fields' => $localIllFormFields,
			];
		} else {
			return [
				'success' => false,
				'title' => translate([
					'text' => 'Invalid Configuration',
					'isPublicFacing' => true,
				]),
				'message' => translate([
					'text' => 'Unable to find the specified form.',
					'isPublicFacing' => true,
				]),
			];
		}

		return $result;
	}

	/** @noinspection PhpUnused */
	public function getSelfCheckSettings(): array {
		if (isset($_REQUEST['locationId'])) {
			$location = new Location();
			$location->locationId = $_REQUEST['locationId'];
			if ($location->find(true)) {
				require_once ROOT_DIR . '/sys/AspenLiDA/SelfCheckSetting.php';
				$scoSettings = new AspenLiDASelfCheckSetting();
				$scoSettings->id = $location->lidaSelfCheckSettingId;
				if ($scoSettings->find(true)) {
					$validBarcodeStyles = [];
					require_once ROOT_DIR . '/sys/AspenLiDA/SelfCheckBarcode.php';
					$barcodeStyle = new AspenLiDASelfCheckBarcode();
					$barcodeStyle->selfCheckSettingsId = $scoSettings->id;
					if($barcodeStyle->find()) {
						while($barcodeStyle->fetch()) {
							$validBarcodeStyles[] = $barcodeStyle->barcodeStyle;
						}
					} else {
						// load defaults
						$validBarcodeStyles = ['codabar', 'upc_a', 'upc_e', 'upc_ean', 'ean13', 'ean8'];
					}
					return [
						'success' => true,
						'settings' => [
							'isEnabled' => $scoSettings->isEnabled,
							'barcodeStyles' => $validBarcodeStyles,
							'barcodeEntryKeyboardType' => $scoSettings->barcodeEntryKeyboardType,
						],
					];
				} else {
					return [
						'success' => false,
						'message' => 'No self-check settings found for location',
					];
				}
			} else {
				return [
					'success' => false,
					'message' => 'No location found with provided id',
				];
			}
		} else {
			return [
				'success' => false,
				'message' => 'Must provide a location id',
			];
		}
	}

	/** @noinspection PhpUnused */
	function getSystemMessages(): array {
		$user = UserAccount::validateAccount($_POST['username'], $_POST['password']);
		if ($user && !($user instanceof AspenError)) {
			$locationId = $_REQUEST['locationId'] ?? null;
			$libraryId = $_REQUEST['libraryId'] ?? null;

			require_once ROOT_DIR . '/sys/LocalEnrichment/SystemMessage.php';
			$systemMessages = [];
			$message = new SystemMessage();
			$message->find();
			while ($message->fetch()) {
				if ($message->isValidForDisplayInApp($user, $locationId, $libraryId)) {
					$systemMessages[] = [
						'id' => (int)$message->id,
						'style' => $message->messageStyle,
						'dismissable' => (int)$message->dismissable,
						'message' => $message->appMessage,
						'showOn' => (string)$message->showOn,
					];
				}
			}
			return [
				'success' => true,
				'systemMessages' => $systemMessages,
			];
		} else {
			return [
				'success' => false,
				'message' => 'Login unsuccessful',
			];
		}
	}

	/** @noinspection PhpUnused */
	function dismissSystemMessage(): array {
		$user = UserAccount::validateAccount($_POST['username'], $_POST['password']);
		if ($user && !($user instanceof AspenError)) {
			if($_REQUEST['systemMessageId']) {
				$id = $_REQUEST['systemMessageId'];
				require_once ROOT_DIR . '/sys/LocalEnrichment/SystemMessage.php';
				$message = new SystemMessage();
				$message->id = $id;
				if ($message->find(true)) {
					require_once ROOT_DIR . '/sys/LocalEnrichment/SystemMessageDismissal.php';
					$systemMessageDismissal = new SystemMessageDismissal();
					$systemMessageDismissal->userId = $user->id;
					$systemMessageDismissal->systemMessageId = $message->id;
					if($systemMessageDismissal->find(true)) {
						return [
							'success' => true,
							'message' => 'Message was already dismissed',
						];
					} else {
						$systemMessageDismissal->insert();
						return [
							'success' => true,
							'message' => 'Message was dismissed',
						];
					}
				} else {
					return [
						'success' => false,
						'message' => 'Could not find the message to dismiss',
					];
				}
			} else {
				return [
					'success' => false,
					'message' => 'Message ID not provided',
				];
			}
		} else {
			return [
				'success' => false,
				'message' => 'Login unsuccessful',
			];
		}
	}

	/**
	 * Returns information about menu links for a library so that they can be displayed within Aspen LiDA and other
	 * third party apps.
	 *
	 * @noinspection PhpUnused
	 */
	function getLibraryLinks() : array {
		$user = $this->getUserForApiCall();
		if ($user && !($user instanceof AspenError)) {
			global $library;
			global $configArray;
			$links = $library->libraryLinks;
			$libraryLinks = [];
			/** @var LibraryLink $libraryLink */
			foreach ($links as $libraryLink) {
				if(!$libraryLink->isValidForDisplayForApp($user)) {
					continue;
				}

				if (empty($libraryLink->category)) {
					$libraryLink->category = 'none-' . $libraryLink->id;
				}
				if (!array_key_exists($libraryLink->category, $libraryLinks)) {
					$libraryLinks[$libraryLink->category] = [];
				}

				$url = $libraryLink->url;
				if(!str_starts_with($url, 'http')) {
					$libraryLink->url = $configArray['Site']['url'] . $url;
				}

				$libraryLinks[$libraryLink->category][$libraryLink->linkText] = $libraryLink;

			}

			return [
				'success' => true,
				'items' => $libraryLinks,
			];
		} else {
			return [
				'success' => false,
				'message' => 'Login unsuccessful',
			];
		}
	}

	/** @noinspection PhpUnused */
	function getMaterialsRequestForm() : array {
		if(!isset($_REQUEST['libraryId'])) {
			return [
				'success' => false,
				'title' => 'Error',
				'message' => 'Unable to locate materials request form. A library id was not given',
			];
		}

		$materialsRequest = MaterialsRequest::getRequestFormFieldsForApi($_REQUEST['libraryId']);

		return 	[
			'success' => true,
			'title' => 'Success',
			'message' => 'Loaded materials request form',
			'form' => $materialsRequest,
		];
	}

	//only returns the portion of settings needed by
	//the front end to get a token
	function getFirebaseMessagingConfig() {
		require_once ROOT_DIR . '/sys/AspenPWA/FirebaseSetting.php';
		$settings = FirebaseSetting::getSettingsForCurrentLibrary();
		if($settings)
		{
			return [
				'success' => true,
				'settings' => $settings->getFirebaseSettings(),
			];
		}
		
		http_response_code(404);
		return [
			'success' => false,
			'error' => 'no settings found'
		];
	}

	/** @noinspection PhpUnused */
	public function getHomeScreenLinks(): array {
		if (isset($_REQUEST['locationId']) || isset($_REQUEST['libraryId'])) {
			$homeScreenLinks = [];
			if (isset($_REQUEST['libraryId'])) {
				$library = new Library();
				$library->libraryId = $_REQUEST['libraryId'];
				if ($library->find(true)) {
					require_once ROOT_DIR . '/sys/AspenLiDA/HomeScreenLinkGroup.php';
					$homeScreenLinkGroup = new HomeScreenLinkGroup();
					$homeScreenLinkGroup->id = $library->lidaHomeScreenLinkGroupId;
					if ($homeScreenLinkGroup->find(true)) {
						$homeScreenLinkGroupEntries = [];
						require_once ROOT_DIR . '/sys/AspenLiDA/HomeScreenLinkGroupEntry.php';
						$homeScreenLinkGroupEntry = new HomeScreenLinkGroupEntry();
						$homeScreenLinkGroupEntry->homeScreenLinkGroupId = $homeScreenLinkGroup->id;
						$homeScreenLinkGroupEntry->orderBy('weight');
						$homeScreenLinkGroupEntry->find();
						while ($homeScreenLinkGroupEntry->fetch()) {
							$homeScreenLinkGroupEntries[] = $homeScreenLinkGroupEntry->homeScreenLinkId;
						}

						foreach ($homeScreenLinkGroupEntries as $homeScreenLinkId) {
							require_once ROOT_DIR . '/sys/AspenLiDA/HomeScreenLink.php';
							$homeScreenLink = new HomeScreenLink();
							$homeScreenLink->id = $homeScreenLinkId;
							$homeScreenLink->orderBy('weight');
							$homeScreenLink->find();
							while ($homeScreenLink->fetch()) {
								$homeScreenLinks[] = $homeScreenLink;
							}
						}
					}
				} else {
					return [
						'success' => false,
						'message' => 'No library found with provided id',
					];
				}
			} else if (isset($_REQUEST['locationId'])) {
				$location = new Location();
				$location->locationId = $_REQUEST['locationId'];
				if ($location->find(true)) {
					require_once ROOT_DIR . '/sys/AspenLiDA/HomeScreenLinkGroup.php';
					$homeScreenLinkGroup = new HomeScreenLinkGroup();
					$homeScreenLinkGroup->id = $location->lidaHomeScreenLinkGroupId;
					if ($homeScreenLinkGroup->find(true)) {
						$homeScreenLinkGroupEntries = [];
						require_once ROOT_DIR . '/sys/AspenLiDA/HomeScreenLinkGroupEntry.php';
						$homeScreenLinkGroupEntry = new HomeScreenLinkGroupEntry();
						$homeScreenLinkGroupEntry->homeScreenLinkGroupId = $homeScreenLinkGroup->id;
						$homeScreenLinkGroupEntry->orderBy('weight');
						$homeScreenLinkGroupEntry->find();
						while ($homeScreenLinkGroupEntry->fetch()) {
							$homeScreenLinkGroupEntries[] = $homeScreenLinkGroupEntry->homeScreenLinkId;
						}

						foreach ($homeScreenLinkGroupEntries as $homeScreenLinkId) {
							require_once ROOT_DIR . '/sys/AspenLiDA/HomeScreenLink.php';
							$homeScreenLink = new HomeScreenLink();
							$homeScreenLink->id = $homeScreenLinkId;
							$homeScreenLink->orderBy('weight');
							$homeScreenLink->find();
							while ($homeScreenLink->fetch()) {
								$homeScreenLinks[] = $homeScreenLink;
							}
						}
					}
				} else {
					return [
						'success' => false,
						'message' => 'No location found with provided id',
					];
				}
			}
			return [
				'success' => true,
				'links' => $homeScreenLinks
			];
		} else {
			return [
				'success' => false,
				'message' => 'Must provide either a Location Id or Library Id',
			];
		}
	}

	public function getHomeScreenLinksByGroup(array $localHomeScreenLinks = null): array {
		$homeScreenLinks = [];
		if ($localHomeScreenLinks) {
			foreach ($localHomeScreenLinks as $homeScreenLink) {
				require_once ROOT_DIR . '/sys/AspenLiDA/HomeScreenLink.php';
				$link = new HomeScreenLink();
				$link->id = $homeScreenLink->homeScreenLinkId;
				$link->find(true);
				$homeScreenLinks[] = $link;
			}
		}

		return $homeScreenLinks;
	}

	function updateAdminPropertiesSearchIndex() : array {
		global $updatingSearchIndex;
		$updatingSearchIndex = true;
		require_once ROOT_DIR . '/sys/Administration/AdminPropertySearchEntry.php';
		$serviceDirectories = scandir(ROOT_DIR . '/services');
		foreach ($serviceDirectories as $serviceDirectory) {
			if ($serviceDirectory != '..' && $serviceDirectory != '.') {
				if (is_dir(ROOT_DIR . '/services/' . $serviceDirectory)) {
					$serviceFiles = scandir(ROOT_DIR . '/services/' . $serviceDirectory);
					foreach ($serviceFiles as $serviceFile) {
						$fullServiceFilePath = ROOT_DIR . '/services/' . $serviceDirectory . '/' . $serviceFile;
						if (is_file($fullServiceFilePath)) {
							$serviceFileShort = substr($serviceFile, 0, strrpos($serviceFile, '.'));
							$serviceClassName = $serviceDirectory . '_' . $serviceFileShort;
							$isObjectEditor = false;
							$serviceClassCodeFhnd = fopen($fullServiceFilePath, 'r');
							while ($serviceClassCodeLine = fgets($serviceClassCodeFhnd)) {
								if (str_contains($serviceClassCodeLine, 'class')) {
									if (str_contains($serviceClassCodeLine, 'extends ObjectEditor')) {
										$isObjectEditor = true;
									}
								}
							}
							fclose($serviceClassCodeFhnd);
							if ($isObjectEditor) {
								//echo("Processing $serviceClassName\n");
								//ob_flush();
								try {
									require_once $fullServiceFilePath;
									$serviceClass = new $serviceClassName();
									$objectStructure = $serviceClass->getObjectStructure();
									$requiredPermissions = $serviceClass->getViewPermissions();
									$requiredModule = $serviceClass->getRequiredModule();

									if ($requiredModule == 'Greenhouse') {
										continue;
									}

									//Get a list of existing properties for the service class
									$searchEntry = new AdminPropertySearchEntry();
									$searchEntry->module = $serviceClass->getModule();
									$searchEntry->action = $serviceClass->getToolName();
									$existingProperties = $searchEntry->fetchAll('propertyName', 'propertyName');

									foreach ($objectStructure as $property) {
										$section = '';
										$this->updateAdminSearchIndexForProperty($serviceClass, $section, $property, $requiredPermissions, $requiredModule, $existingProperties);
									}

									//Delete any properties that no longer exist in the service class
									foreach ($existingProperties as $existingProperty) {
										$searchEntry = new AdminPropertySearchEntry();
										$searchEntry->module = $serviceClass->getModule();
										$searchEntry->action = $serviceClass->getToolName();
										$searchEntry->propertyName = $existingProperty;
										$searchEntry->delete(true);
									}
								}catch (Throwable $e) {
									global $logger;
									$logger->log("Error processing $serviceClassName: " . $e->getMessage(), Logger::LOG_WARNING);
								}
							}else{
								//echo("Skipping $serviceDirectory/$serviceFile\n");
								//ob_flush();
							}
						}
					}
				}
			}
		}
		return [
			'success' => true,
			'message' => 'Admin Property Search Index Updated'
		];
	}

	private function updateAdminSearchIndexForProperty(ObjectEditor $serviceClass, $section, array $property, array $requiredPermissions, ?string $requiredModule, array &$existingProperties) : void {
		require_once ROOT_DIR . '/sys/Administration/AdminPropertySearchEntry.php';
		if ($property['type'] == 'section') {
			if (!empty($section)) {
				$section .= ' > ';
			}
			$section .= $property['label'];
			foreach ($property['properties'] as $subProperty) {
				$this->updateAdminSearchIndexForProperty($serviceClass, $section, $subProperty, $requiredPermissions, $requiredModule, $existingProperties);
			}
		}elseif ($property['type'] != 'method' && $property['type'] != 'hidden'){
			$searchEntry = new AdminPropertySearchEntry();
			//Set the unique properties
			$searchEntry->module = $serviceClass->getModule();
			$searchEntry->action = $serviceClass->getToolName();
			$searchEntry->propertyName = $property['property'];
			$propertyExistsInEntry = false;
			if ($searchEntry->find(true)) {
				$propertyExistsInEntry = true;
			}
			//Update additional information
			$searchEntry->section = $section;
			$searchEntry->toolTitle = $serviceClass->getPageTitle();
			$searchEntry->label = $property['label'];
			$searchEntry->keywords = "{$property['property']} {$property['label']}";
			if (!empty($property['description'])) {
				$searchEntry->keywords .= ' ' . $property['description'];
			}
			if (!empty($property['note'])) {
				$searchEntry->keywords .= ' ' . $property['note'];
			}
			$searchEntry->requiredModule = $requiredModule ?? '';
			$searchEntry->requiredPermissions = implode('|', $requiredPermissions);

			$propertyExistsInEntry ? $searchEntry->update() : $searchEntry->insert();

			unset($existingProperties[$property['property']]);

			if ($property['type'] == 'oneToMany') {
				//TODO: Index One To Many objects as well, similar to sections?
			}
		}
	}
	function getBreadcrumbs(): array {
		return [];
	}
}
