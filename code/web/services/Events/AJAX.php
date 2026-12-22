<?php

require_once ROOT_DIR . '/JSON_Action.php';

class Events_AJAX extends JSON_Action {
	function launch($method = null): void {
		$this->checkRequiredModule('Events');
		parent::launch($method);
	}

	/** @noinspection PhpUnused */
	public function getEventTypesAndSubLocationsForLocation() : array {
		$this->requireLoggedInUser();
		$this->checkRequiredPermission(["View Event Reports for All Libraries","View Event Reports for Home Library",'Administer Events for All Locations', 'Administer Events for Home Library Locations', 'Administer Events for Home Location']);
		require_once ROOT_DIR . '/sys/Events/EventType.php';
		$result = [
			'success' => false,
			'title' => translate([
				'text' => "Error",
				'isAdminFacing' => true,
			]),
			'message' =>  translate([
				'text' => 'Unknown location',
				'isAdminFacing' => true,
			])
		];
		if (!empty($_REQUEST['locationId'])) {
			$eventTypeIds = EventType::getEventTypeIdsForLocation($_REQUEST['locationId']);
			$eventTypes = [];
			foreach ($eventTypeIds as $eventTypeId) {
				$eventTypes[$eventTypeId] = EventType::getTypeName($eventTypeId);
			}
			$sublocations = Location::getEventSublocations($_REQUEST['locationId']);
			if (!empty($eventTypeIds)) {
				$result = [
					'success' => true,
					'eventTypes' => json_encode($eventTypes),
					'sublocations' => json_encode($sublocations),
				];
			} else {
				$result = [
					'success' => true,
					'eventTypeIds' => '',
					'title' => translate([
						'text' => "No available event types",
						'isAdminFacing' => true,
					]),
					'message' => translate([
						'text' => 'No event types are available for this location.',
						'isAdminFacing' => true,
					])
				];
			}
		}
		return $result;
	}

	/** @noinspection PhpUnused */
	public function getEventTypeFields() : array {
		$this->requireLoggedInUser();
		$this->checkRequiredPermission([
			'Administer Events for All Locations',
			'Administer Events for Home Library Locations',
			'Administer Events for Home Location'
		]);
		require_once ROOT_DIR . '/sys/Events/EventType.php';
		$result = [
			'success' => false,
			'title' => translate([
				'text' => "Error",
				'isAdminFacing' => true,
			]),
			'message' =>  translate([
				'text' => 'Unknown event type.',
				'isAdminFacing' => true,
			])
		];
		if (!empty($_REQUEST['eventTypeId'])) {
			global $activeLanguage;
			$eventType = new EventType();
			$eventType->id = $_REQUEST['eventTypeId'];
			if ($eventType->find(true)) {
				$fieldStructure = $eventType->getFieldSetFieldsByUse(1);
				global $interface;
				$fieldHTML = [];
				foreach ($fieldStructure as $property) {
					$interface->assign('property', $property);
					$fieldHTML[] = $interface->fetch('DataObjectUtil/property.tpl');
				}
				$locations = $eventType->getLocations();
				$editFormInstructions = $eventType->getTextBlockTranslation('editFormInstructions', $activeLanguage->code);
				$result = [
					'success' => true,
					'eventType' => $eventType->jsonSerialize(),
					'typeFields' => $fieldHTML,
					'editFormInstructions' => $editFormInstructions,
					'locationIds' => json_encode(array_keys($locations)),
				];
			}
		} else {
			// Event type value is probably the placeholder prompt
			$result = [
				'success' => true,
				'status' => 'resetForm',
			];
		}
		return $result;
	}

	/** @noinspection PhpUnused */
	public function getFieldSetFields(): array {
		$result = [
			'success' => false,
			'title' => translate([
				'text' => "Error",
				'isAdminFacing' => true,
			]),
			'message' =>  translate([
				'text' => 'You must log in first.',
				'isAdminFacing' => true,
			])
		];
		if (!UserAccount::isLoggedIn()) {
			return $result;
		}

		require_once ROOT_DIR . '/sys/Events/EventFieldSet.php';
		$fieldSet = new EventFieldSet();
		$fieldSet->id = $_REQUEST['fieldSetId'];

		$selectedFields = [];

		foreach ($fieldSet->getEventFields() as $field) {
			array_push($selectedFields, $field->eventFieldId);
		}

		return [
			'success' => true,
			'selectedFields' => $selectedFields,
		];
	}

	/** @noinspection PhpUnused */
	public function getFieldsByUse() {
		$result = [
			'success' => false,
			'title' => translate([
				'text' => "Error",
				'isAdminFacing' => true,
			]),
			'message' =>  translate([
				'text' => 'You must log in first.',
				'isAdminFacing' => true,
			])
		];
		if (!UserAccount::isLoggedIn()) {
			return $result;
		}

		$fieldUse = $_REQUEST['fieldUse'];

		if (is_null($fieldUse) || $fieldUse == "0") {
			$result['message'] = 'You must select a valid field use.';
			return $result;
		}

		require_once ROOT_DIR . '/sys/Events/EventField.php';

		if ($fieldUse == '1'){
			$fieldList = EventField::getEventInformationFieldList();
		}
		if ($fieldUse == '2'){
			$fieldList = EventField::getEventRegistrationFieldList();
		}
		
		return [
			'success' => true,
			'useFields' => $fieldList,
		];
	}

	/** @noinspection PhpUnused */
	public function exportUsageData() : void {
		$this->requireLoggedInUser();
		$this->checkRequiredPermission([
			"View Event Reports for All Libraries",
			"View Event Reports for Home Library",
		]);
		require_once ROOT_DIR . '/services/Events/EventGraphs.php';
		$aspenUsageGraph = new Events_EventGraphs();
		$aspenUsageGraph->buildCSV();
	}

	/** @noinspection PhpUnused */
	public function iCalendarExport() : array  {
		$result = [
			'success' => false,
			'title' => translate([
				'text' => "Error",
				'isAdminFacing' => false,
			]),
			'message' => translate([
				'text' => 'Could not export event.',
				'isAdminFacing' => false,
			])
		];
		$eventId = $_REQUEST['eventId'] ?? '';
		$wholeSeries = $_REQUEST['wholeSeries'] ?? '';
		if (!empty($eventId)) {
			global $interface;
			global $configArray;
			$interface->assign('timezone', $configArray['Site']['timezone']);
			$eventIdParts = explode("_", $eventId, 3);
			if (isset($eventIdParts[2])) {
				switch ($_REQUEST['source']) {
					case 'event_assabet':
						require_once ROOT_DIR . '/RecordDrivers/AssabetEventRecordDriver.php';
						$driver = new AssabetEventRecordDriver($eventId);
						break;
					case 'event_communico':
						require_once ROOT_DIR . '/RecordDrivers/CommunicoEventRecordDriver.php';
						$driver = new CommunicoEventRecordDriver($eventId);
						break;
					case 'event_libcal':
						require_once ROOT_DIR . '/RecordDrivers/SpringshareLibCalEventRecordDriver.php';
						$driver = new SpringshareLibCalEventRecordDriver($eventId);
						break;
					case 'library_calendar_event':
						require_once ROOT_DIR . '/RecordDrivers/LibraryCalendarEventRecordDriver.php';
						$driver = new LibraryCalendarEventRecordDriver($eventId);
						break;
					case 'event_aspenEvent':
						require_once ROOT_DIR . '/RecordDrivers/AspenEventRecordDriver.php';
						$driver = new AspenEventRecordDriver($eventId);
						break;
					case 'event_localhop':
						require_once ROOT_DIR . '/RecordDrivers/LocalHopEventRecordDriver.php';
						$driver = new LocalHopEventRecordDriver($eventId);
						break;
					default:
						return [
							'success' => false,
							'title' => translate([
								'text' => "Error",
								'isAdminFacing' => false,
							]),
							'message' => translate([
								'text' => 'Could not find record driver for ' . $_REQUEST['source'],
								'isAdminFacing' => false,
							])
						];
				}
				$interface->assign('title', $driver->getTitle());
				$description = $driver->getDescription() ?? '';
				$description = str_replace("<p>", " <p>", $description);
				$interface->assign('htmlDescription', $description);
				$description = preg_replace("/(\r\n)/", "\\n\\n", $description);
				$description = str_replace("&nbsp;", "", $description);
				$description = preg_replace("/(<br\s?\/?>)|(<\/p>)/", "\\n\\n", $description);
				$description = strip_tags($description);
				$description = preg_replace("([;,])", '\\\\$0', $description);
				$interface->assign('description', $description);
				$interface->assign('location', $driver->getBranch());
				$interface->assign('sublocation', $driver->getRoom());
				$event = new stdClass();
				$startDate = $driver->getStartDate();
				$endDate = $driver->getEndDate();
				$event->date = $startDate->format("Ymd\THis");
				$interval = $startDate->diff($endDate);
				$interface->assign('hours', $interval->h);
				$interface->assign('minutes', $interval->i);
				$event->uid = $eventId;
				$event->sublocation = $driver->getRoom() ?? '';
				$event->status = $driver->getStatus() == 'Cancelled' ? 'Cancelled' : '';
				$instances[] = $event;
				if ($_REQUEST['source'] == 'event_aspenEvent' && $wholeSeries) {
					$eventInstance = new EventInstance();
					$eventInstance->id = $eventIdParts[2];
					$eventInstance->find(true);
					$series = $eventInstance->getSeries(true);
					foreach ($series as $instance) {
						$event = new stdClass();
						$date = $instance->date . "T" . $instance->time;
						$event->date = preg_replace('/([-:])/', '', $date);
						$event->uid = join("_", [
							$eventIdParts[0],
							$eventIdParts[0],
							$instance->id
						]);
						$event->sublocation = $instance->getSublocation() ?? '';
						$event->status = $instance->status ? '' : 'Cancelled';
						$instances[] = $event;
					}
				}
				$interface->assign('instances', $instances);
				$icsFile = $interface->fetch('Events/ics-export.tpl');
				$result = [
					'success' => true,
					'icsFile' => $icsFile,
				];
			}
		}
		return $result;
	}

	/** @noinspection PhpUnused */
	function getCopyEventsForm() : array {
		$this->requireLoggedInUser();
		$this->checkRequiredPermission([
			'Administer Events for All Locations',
			'Administer Events for Home Library Locations',
			'Administer Events for Home Location'
		]);
		$this->checkRequiredParameters(['eventId']);
		global $interface;
		require_once ROOT_DIR . '/sys/Events/Event.php';
		require_once ROOT_DIR . '/sys/Events/EventType.php';
		$event = new Event();
		$event->id = $_REQUEST['eventId'];
		if ($event->find(true)) {
			$eventId = $event->id;
			$eventLabel = $event->title;
			$interface->assign('eventId', $eventId);
			$interface->assign('eventLabel', $eventLabel);

			$eventType = new EventType();
			$eventType->id = $event->eventTypeId;
			if ($eventType->find(true)) {
				if (!$eventType->titleCustomizable) {
					$interface->assign('eventTitle', $eventType->title);
				}
			}

			$locationsForType = EventType::getLocationIdsForEventType($event->eventTypeId);
			if (UserAccount::userHasPermission('Administer Events for All Locations')) {
				$locationList = Location::getLocationList(false);
			} else if (UserAccount::userHasPermission('Administer Events for Home Library Locations')) {
				$locationList = Location::getLocationList(true);
			} else {
				$user = UserAccount::getLoggedInUser();
				$locationList[$user->homeLocationId] = $user->getHomeLocation()->displayName;
				$locationList = $locationList + $user->getAdditionalAdministrationLocations();
			}
			$locationList = array_intersect(array_flip($locationList), $locationsForType);
			if (count($locationList) == 0) {
				$locationList[0] = translate(['text' => "No locations available for this event type", 'isAdminFacing' => true]);
			}
			$sublocationList = Location::getEventSublocations($event->locationId);
			$interface->assign('locationList', $locationList);
			$interface->assign('sublocationList', $sublocationList);
			$modalBody = $interface->fetch('Events/copyEventsForm.tpl');

			return [
				'success' => true,
				'title' => translate([
					'text' => "Copy $eventLabel",
					'isAdminFacing' => true,
				]),
				'modalBody' => $modalBody,
				'modalButtons' => "<button onclick=\"return AspenDiscovery.Events.processCopyEventsForm();\" class=\"modal-buttons btn btn-primary\">" . translate([
						'text' => 'Copy',
						'isAdminFacing' => true,
					]) . "</button>",
			];
		}else{
			return[
				'success' => false,
				'message' => translate([
					'text' => "Event to copy could not be found.",
					'isAdminFacing' => true,
				])
			];
		}
	}

	/** @noinspection PhpUnused */
	function doCopyEvent() : array {
		$this->requireLoggedInUser();
		$this->checkRequiredPermission([
			'Administer Events for All Locations',
			'Administer Events for Home Library Locations',
			'Administer Events for Home Location'
		]);
		$this->checkRequiredParameters(['name', 'locationId', 'date', 'id']);

		$eventInstancesCreated = 0;
		$id = $_REQUEST['id'];
		$name = $_REQUEST['name'];
		$locationId = $_REQUEST['locationId'];
		$sublocationId = $_REQUEST['sublocationId'];
		$startDate = $_REQUEST['date'];

		require_once ROOT_DIR . '/sys/Events/Event.php';
		$curObj = new Event();
		$curObj->id = $id;
		if ($curObj->find(true)) {
			$newEvent = clone $curObj;
			$newEvent->id = null;
			$newEvent->title = $name;
			foreach($curObj->getAllTypeFields() as $key => $value) {
				$newEvent->_typeFields[$key] = $value;
			}
			if (!empty($locationId)) {
				$newEvent->locationId = $locationId;
			}
			if (!empty($sublocationId)) {
				$newEvent->sublocationId = $sublocationId;
			}
			if (!empty($startDate)) {
				$newEvent->startDate = $startDate;
			}
			if ($newEvent->insert()) {
				$eventInstancesCreated = $newEvent->getInstanceCount();
				if ($eventInstancesCreated == 1) {
					return [
						'success' => true,
						'title' => 'Success',
						'message' => "Created $name and scheduled for $startDate."
					];
				} else if ($eventInstancesCreated > 1) {
					return [
						'success' => true,
						'title' => 'Success',
						'message' => "Created $eventInstancesCreated future dates for $name. Please verify that they are correct."
					];
				} else {
					return [
						'success' => true,
						'title' => 'Success',
						'message' => "Copied $name but did not create future dates for this event.  Please edit your event to set dates."
					];
				}

			} else {
				return [
					'success' => false,
					'title' => 'Error',
					'message' => "Unable to create new event",
				];
			}
		}
		return [
			'success' => false,
			'title' => 'Error',
			'message' => "Unable to create new event",
		];
	}

	/** @noinspection PhpUnused */
	function getListPrintOptions() : array {
		global $interface;
		global $library;
		$interface->assign('week', strip_tags($_REQUEST['week']));
		$interface->assign('month', strip_tags($_REQUEST['month']));
		$interface->assign('year', strip_tags($_REQUEST['year']));

		$calendarDisplaySettingId = 0;
		require_once ROOT_DIR . '/sys/Events/CalendarDisplaySettingLibrary.php';
		$setting = new CalendarDisplaySettingLibrary();
		$setting->libraryId = $library->libraryId;
		if ($setting->find(true)) {
			$calendarDisplaySettingId = $setting->calendarDisplaySettingId;
		}

		$eventFieldIds = [];
		if (!empty ($calendarDisplaySettingId)) {
			require_once ROOT_DIR . '/sys/Events/EventFieldCalendarOptions.php';
			require_once ROOT_DIR . '/sys/Events/EventField.php';
			$printedOptions = new EventFieldCalendarOptions();
			$printedOptions->calendarDisplaySettingId = $calendarDisplaySettingId;
			$printedOptions->orderBy('weight');
			$printedOptions->find();
			while ($printedOptions->fetch()) {
				$eventFieldIds[$printedOptions->eventFieldId] = array(
					'name' => null,
					'printedCalendar' => $printedOptions->printedCalendar,
					'printedAgenda' => $printedOptions->printedAgenda,
				);
			}

			foreach ($eventFieldIds as $eventFieldId => $printOption) {
				if ($eventFieldId < 0) {
					if ($eventFieldId == -2) {
						$eventFieldIds[$eventFieldId]['name'] = 'Description';
					}else if ($eventFieldId == -3) {
						$eventFieldIds[$eventFieldId]['name'] = 'Branch';
					}else if ($eventFieldId == -4) {
						$eventFieldIds[$eventFieldId]['name'] = 'Room';
					}
				} else {
					$eventField = new EventField();
					$eventField->id = $eventFieldId;
					if ($eventField->find(true)) {
						$eventFieldIds[$eventFieldId]['name'] = $eventField->name;
					}
				}
			}
		}

		$interface->assign('eventFields', $eventFieldIds);

		return [
			'title' => translate([
				'text' => 'Print Options',
				'isAdminFacing' => 'true',
			]),
			'modalBody' => $interface->fetch('Events/calendar-print-options.tpl'),
			'modalButtons' => "<button class='tool btn btn-primary' onclick='AspenDiscovery.Events.buildAndOpenPrintUrl()'>" . translate([
					'text' => 'Print',
					'isAdminFacing' => 'true',
				]) . "</button>",
		];
	}
	/** @noinspection PhpUnused */
	function checkEventsForType() : array {
		$this->requireLoggedInUser();
		$this->checkRequiredPermission([
			'Administer Events for All Locations',
			'Administer Events for Home Library Locations',
			'Administer Events for Home Location'
		]);

		$titleCustomizable = (isset($_REQUEST['titleCustomizable']) && $_REQUEST['titleCustomizable'] == 'true') ? 1 : 0;
		$descriptionCustomizable = (isset($_REQUEST['descriptionCustomizable']) && $_REQUEST['descriptionCustomizable'] == 'true') ? 1 : 0;
		$coverCustomizable = (isset($_REQUEST['coverCustomizable']) && $_REQUEST['coverCustomizable'] == 'true') ? 1 : 0;
		$eventLengthCustomizable = (isset($_REQUEST['eventLengthCustomizable']) && $_REQUEST['eventLengthCustomizable'] == 'true') ? 1 : 0;
		$displayEventBranchOnThumbnailCustomizable = (isset($_REQUEST['displayEventBranchOnThumbnailCustomizable']) && $_REQUEST['displayEventBranchOnThumbnailCustomizable'] == 'true') ? 1 : 0;

		//If everything is customizable no need to prompt user
		$customizableFields = $titleCustomizable + $descriptionCustomizable + $coverCustomizable + $eventLengthCustomizable;
		$numChanges = 0;

		/** @noinspection PhpConditionAlreadyCheckedInspection */
		if ($customizableFields < 4) {
			require_once ROOT_DIR . '/sys/Events/EventType.php';
			$eventType = new EventType();
			$eventType->id = $_REQUEST['objectId'];
			if ($eventType->find(true)) {
				$titleCustomizationChanged = ($eventType->titleCustomizable != $titleCustomizable) ? 1 : 0;
				$descriptionCustomizationChanged = ($eventType->descriptionCustomizable != $descriptionCustomizable) ? 1 : 0;
				$coverCustomizationChanged = ($eventType->coverCustomizable != $coverCustomizable) ? 1 : 0;
				$eventLengthCustomizationChanged = ($eventType->lengthCustomizable != $eventLengthCustomizable) ? 1 : 0;
				$displayEventBranchOnThumbnailChanged = ($eventType->displayEventBranchOnThumbnailCustomizable != $displayEventBranchOnThumbnailCustomizable) ? 1 : 0;

				$numChanges = $titleCustomizationChanged + $descriptionCustomizationChanged + $coverCustomizationChanged + $eventLengthCustomizationChanged + $displayEventBranchOnThumbnailChanged;
			}
		}


		if (!empty($_REQUEST['objectId']) && is_numeric($_REQUEST['objectId']) && $customizableFields < 4 && $numChanges > 0) {
			require_once ROOT_DIR . '/sys/Events/Event.php';
			$eventOfType = new Event();
			$eventOfType->eventTypeId = $_REQUEST['objectId'];
			$eventOfType->deleted = 0;
			if ($eventOfType->find(true)) {
				$result = [
					'success' => true,
					'title' => translate([
						'text' => 'Update All Events of This Type?',
						'isAdminFacing' => true,
					]),
					'modalBody' => translate([
						'text' => 'Customization settings for this Event Type have changed, saving will update all existing events of this type to match the defaults. Do you want to continue?',
						'isAdminFacing' => true,
					]),
					'modalButtons' => "<button class='tool btn btn-primary modal-btn' onclick='AspenDiscovery.Events.saveEventsForType(true)'>Yes</button><button class='tool btn btn-primary modal-btn' onclick='return AspenDiscovery.closeLightbox()'>No</button>",
				];
			} else {
				$result = [
					'success' => true,
					'noEventsOfType' => true,
				];
			}
		} else {
			$result = [
				'success' => true,
				'noEventsOfType' => true,
			];
		}

		return $result;

	}

	/** @noinspection PhpUnused */
	function saveEventsForType() : array {
		$this->requireLoggedInUser();
		$this->checkRequiredPermission([
			'Administer Events for All Locations',
			'Administer Events for Home Library Locations',
			'Administer Events for Home Location'
		]);

		$result = [
			'success' => true,
		];
		$titleCustomizable = isset($_REQUEST['titleCustomizable']) && $_REQUEST['titleCustomizable'] == 'true';
		$descriptionCustomizable = isset($_REQUEST['descriptionCustomizable']) && $_REQUEST['descriptionCustomizable'] == 'true';
		$coverCustomizable = isset($_REQUEST['coverCustomizable']) && $_REQUEST['coverCustomizable'] == 'true';
		$eventLengthCustomizable = isset($_REQUEST['eventLengthCustomizable']) && $_REQUEST['eventLengthCustomizable'] == 'true';
		$displayEventBranchOnThumbnailCustomizable = (isset($_REQUEST['displayEventBranchOnThumbnailCustomizable']) && $_REQUEST['displayEventBranchOnThumbnailCustomizable'] == 'true') ? 1 : 0;

		if (!$titleCustomizable || !$descriptionCustomizable || !$coverCustomizable || !$eventLengthCustomizable || !$displayEventBranchOnThumbnailCustomizable) {
			//Update all Events of this Event Type
			require_once ROOT_DIR . '/sys/Events/Event.php';
			$eventOfType = new Event();
			$eventOfType->eventTypeId = $_REQUEST['objectId'];
			$eventOfType->find();
			while ($eventOfType->fetch()) {
				if (!$titleCustomizable) {
					$eventOfType->title = $_REQUEST['title'];
				}
				if (!$descriptionCustomizable) {
					$eventOfType->description = $_REQUEST['description'];
				}
				if (!$coverCustomizable) {
					$eventOfType->cover = $_REQUEST['cover'];
				}
				if (!$eventLengthCustomizable) {
					$eventOfType->eventLength = $_REQUEST['eventLength'];
				}
				if (!$displayEventBranchOnThumbnailCustomizable) {
					$eventOfType->displayEventBranchOnThumbnail = $_REQUEST['displayEventBranchOnThumbnail'];
				}
				$eventOfType->update('Save Event Type');
				$result = [
					'success' => true,
				];
			}
		}
		return $result;
	}

	/**
	 * @return array
	 */
	public function getStaffRegistrationModal(): array {
		$this->requireLoggedInUser();

		$eventInstanceId = $_REQUEST['eventInstanceId'] ?? null;
		if (empty($eventInstanceId)) {
			return [
				'success' => false,
				'title' => translate(['text' => 'Error', 'isAdminFacing' => true]),
				'message' => translate(['text' => 'Event instance ID is required.', 'isAdminFacing' => true]),
			];
		}

		require_once ROOT_DIR . '/sys/Events/EventInstance.php';
		$eventInstance = new EventInstance();
		$eventInstance->id = $eventInstanceId;
		if (!$eventInstance->find(true)) {
			return [
				'success' => false,
				'title' => translate(['text' => 'Error', 'isAdminFacing' => true]),
				'message' => translate(['text' => 'Event not found.', 'isAdminFacing' => true]),
			];
		}

		$parentEvent = $eventInstance->getParentEvent();

		require_once ROOT_DIR . '/services/EventRegistrationService.php';
		if (!EventRegistrationService::canStaffRegisterUsersForLocation($parentEvent->locationId)) {
			return [
				'success' => false,
				'title' => translate(['text' => 'Permission Denied', 'isAdminFacing' => true]),
				'message' => translate(['text' => 'You do not have permission to register users for this event.', 'isAdminFacing' => true]),
			];
		}

		require_once ROOT_DIR . '/sys/Events/UserAspenEventInstanceRegistration.php';
		global $interface;
		$interface->assign('eventInstanceId', $eventInstanceId);
		$interface->assign('eventTitle', $parentEvent->title);
		$interface->assign('eventDate', $eventInstance->date);
		$interface->assign('eventTime', $eventInstance->time);
		$interface->assign('numberOfSeats', $eventInstance->getEffectiveNumberOfSeats());
		$interface->assign('availableSeats', EventRegistrationService::getAvailableSeats($eventInstance));
		$interface->assign('registrationCount', EventRegistrationService::getRegistrationCount((int)$eventInstance->id));

		$eventType = $eventInstance->getEventType();
		$attendeeCategories = $eventType !== null ? $eventType->getEventTypeAttendeeCategories() : [];
		$interface->assign('attendeeCategories', $attendeeCategories);
		$interface->assign('registrationFormStructure', $eventType !== null ? $eventType->getFieldSetFieldsByUse(2) : []);

		return [
			'success' => true,
			'title' => translate(['text' => 'Register Patron for Event', 'isAdminFacing' => true]),
			'modalBody' => $interface->fetch('Events/staffRegistrationModal.tpl'),
			'modalButtons' => '',
		];
	}

	/**
	 * @return array
	 */
	public function lookupPatronByBarcode(): array {
		$this->requireLoggedInUser();

		require_once ROOT_DIR . '/services/EventRegistrationService.php';

		if (!EventRegistrationService::canStaffRegisterUsers()) {
			return [
				'success' => false,
				'title' => translate(['text' => 'Permission Denied', 'isAdminFacing' => true]),
				'message' => translate(['text' => 'You do not have permission to register users for events.', 'isAdminFacing' => true]),
			];
		}

		$barcode = $_REQUEST['barcode'] ?? '';
		return EventRegistrationService::lookupUserByBarcode($barcode);
	}

	/**
	 * @return array
	 */
	public function staffRegisterUserForEvent(): array {
		$this->requireLoggedInUser();

		require_once ROOT_DIR . '/services/EventRegistrationService.php';

		$eventInstanceId = $_REQUEST['eventInstanceId'] ?? null;
		$userId = $_REQUEST['userId'] ?? null;

		if (empty($eventInstanceId) || empty($userId)) {
			return [
				'success' => false,
				'title' => translate(['text' => 'Error', 'isAdminFacing' => true]),
				'message' => translate(['text' => 'Event instance ID and user ID are required.', 'isAdminFacing' => true]),
			];
		}

		require_once ROOT_DIR . '/sys/Events/EventInstance.php';
		$eventInstance = new EventInstance();
		$eventInstance->id = $eventInstanceId;
		if (!$eventInstance->find(true)) {
			return [
				'success' => false,
				'title' => translate(['text' => 'Error', 'isAdminFacing' => true]),
				'message' => translate(['text' => 'Event not found.', 'isAdminFacing' => true]),
			];
		}

		$parentEvent = $eventInstance->getParentEvent();
		if (!EventRegistrationService::canStaffRegisterUsersForLocation($parentEvent->locationId)) {
			return [
				'success' => false,
				'title' => translate(['text' => 'Permission Denied', 'isAdminFacing' => true]),
				'message' => translate(['text' => 'You do not have permission to register users for this event.', 'isAdminFacing' => true]),
			];
		}

		$attendeeCounts = [];
		if (isset($_REQUEST['attendeeCategory']) && is_array($_REQUEST['attendeeCategory'])) {
			$attendeeCounts = $_REQUEST['attendeeCategory'];
		}

		$eventFieldValues = EventRegistrationService::getSubmittedEventFieldValues($eventInstance, $_REQUEST);

		$staffUserId = UserAccount::getActiveUserId();
		return EventRegistrationService::registerUserForEvent((int)$userId, (int)$eventInstanceId, (int)$staffUserId, $attendeeCounts, $eventFieldValues);
	}

	/**
	 * @return array
	 */
	public function staffUnregisterUserFromEvent(): array {
		$this->requireLoggedInUser();

		require_once ROOT_DIR . '/services/EventRegistrationService.php';

		$eventInstanceId = $_REQUEST['eventInstanceId'] ?? null;
		$userId = $_REQUEST['userId'] ?? null;

		if (empty($eventInstanceId) || empty($userId)) {
			return [
				'success' => false,
				'title' => translate(['text' => 'Error', 'isAdminFacing' => true]),
				'message' => translate(['text' => 'Event instance ID and user ID are required.', 'isAdminFacing' => true]),
			];
		}

		require_once ROOT_DIR . '/sys/Events/EventInstance.php';
		$eventInstance = new EventInstance();
		$eventInstance->id = $eventInstanceId;
		if (!$eventInstance->find(true)) {
			return [
				'success' => false,
				'title' => translate(['text' => 'Error', 'isAdminFacing' => true]),
				'message' => translate(['text' => 'Event not found.', 'isAdminFacing' => true]),
			];
		}

		$parentEvent = $eventInstance->getParentEvent();
		if (!EventRegistrationService::canStaffRegisterUsersForLocation($parentEvent->locationId)) {
			return [
				'success' => false,
				'title' => translate(['text' => 'Permission Denied', 'isAdminFacing' => true]),
				'message' => translate(['text' => 'You do not have permission to manage registrations for this event.', 'isAdminFacing' => true]),
			];
		}

		return EventRegistrationService::unregisterUserFromEvent((int)$userId, (int)$eventInstanceId);
	}

	/**
	 * @return array
	 */
	public function getEventRegistrations(): array {
		$this->requireLoggedInUser();

		require_once ROOT_DIR . '/services/EventRegistrationService.php';

		$eventInstanceId = $_REQUEST['eventInstanceId'] ?? null;
		if (empty($eventInstanceId)) {
			return [
				'success' => false,
				'title' => translate(['text' => 'Error', 'isAdminFacing' => true]),
				'message' => translate(['text' => 'Event instance ID is required.', 'isAdminFacing' => true]),
			];
		}

		require_once ROOT_DIR . '/sys/Events/EventInstance.php';
		$eventInstance = new EventInstance();
		$eventInstance->id = $eventInstanceId;
		if (!$eventInstance->find(true)) {
			return [
				'success' => false,
				'title' => translate(['text' => 'Error', 'isAdminFacing' => true]),
				'message' => translate(['text' => 'Event not found.', 'isAdminFacing' => true]),
			];
		}

		$parentEvent = $eventInstance->getParentEvent();
		if (!EventRegistrationService::canStaffManagePatronEventAttendance($parentEvent->locationId)) {
			return [
				'success' => false,
				'title' => translate(['text' => 'Permission Denied', 'isAdminFacing' => true]),
				'message' => translate(['text' => 'You do not have permission to view registrations for this event.', 'isAdminFacing' => true]),
			];
		}

		require_once ROOT_DIR . '/sys/Events/UserAspenEventInstanceRegistration.php';
		$registrations = UserAspenEventInstanceRegistration::getRegistrationsForEvent((int)$eventInstanceId);

		$registrationData = [];
		foreach ($registrations as $registration) {
			$user = $registration->getUser();
			$staffUser = $registration->getStaffUser();
			$registrationData[] = [
				'id' => $registration->id,
				'userId' => $registration->userId,
				'userName' => $user ? $user->getDisplayName() : 'Unknown',
				'userBarcode' => $user ? $user->ils_barcode : '',
				'userEmail' => $user ? $user->email : '',
				'attended' => (bool)$registration->attended,
				'registeredByStaff' => $registration->wasRegisteredByStaff(),
				'staffName' => $staffUser ? $staffUser->getDisplayName() : null,
				'dateRegistered' => $registration->createdAt ? date('Y-m-d H:i', strtotime($registration->createdAt)) : null,
			];
		}

		return [
			'success' => true,
			'registrations' => $registrationData,
			'totalCount' => count($registrationData),
			'availableSeats' => EventRegistrationService::getAvailableSeats($eventInstance),
			'numberOfSeats' => $eventInstance->getEffectiveNumberOfSeats(),
		];
	}

	/**
	 * @return array
	 */
	public function markAttendance(): array {
		$this->requireLoggedInUser();

		require_once ROOT_DIR . '/services/EventRegistrationService.php';

		$registrationId = $_REQUEST['registrationId'] ?? null;
		$attended = $_REQUEST['attended'] ?? null;

		if (empty($registrationId)) {
			return [
				'success' => false,
				'title' => translate(['text' => 'Error', 'isAdminFacing' => true]),
				'message' => translate(['text' => 'Registration ID is required.', 'isAdminFacing' => true]),
			];
		}

		require_once ROOT_DIR . '/sys/Events/UserAspenEventInstanceRegistration.php';
		$registration = new UserAspenEventInstanceRegistration();
		$registration->id = $registrationId;
		if (!$registration->find(true)) {
			return [
				'success' => false,
				'title' => translate(['text' => 'Error', 'isAdminFacing' => true]),
				'message' => translate(['text' => 'Registration not found.', 'isAdminFacing' => true]),
			];
		}

		$eventInstance = $registration->getEventInstance();
		if (!$eventInstance) {
			return [
				'success' => false,
				'title' => translate(['text' => 'Error', 'isAdminFacing' => true]),
				'message' => translate(['text' => 'Event not found.', 'isAdminFacing' => true]),
			];
		}

		$parentEvent = $eventInstance->getParentEvent();
		if (!EventRegistrationService::canStaffManagePatronEventAttendance($parentEvent->locationId)) {
			return [
				'success' => false,
				'title' => translate(['text' => 'Permission Denied', 'isAdminFacing' => true]),
				'message' => translate(['text' => 'You do not have permission to mark attendance for this event.', 'isAdminFacing' => true]),
			];
		}

		$registration->attended = $attended ? 1 : 0;
		if ($registration->update()) {
			return [
				'success' => true,
				'title' => translate(['text' => 'Success', 'isAdminFacing' => true]),
				'message' => translate(['text' => 'Attendance updated successfully.', 'isAdminFacing' => true]),
			];
		}

		return [
			'success' => false,
			'title' => translate(['text' => 'Error', 'isAdminFacing' => true]),
			'message' => translate(['text' => 'Failed to update attendance.', 'isAdminFacing' => true]),
		];
	}

}