<?php
require_once ROOT_DIR . '/Action.php';
require_once ROOT_DIR . '/RecordDrivers/OmekaRecordDriver.php';

class Omeka_Home extends Action {
	private OmekaRecordDriver $recordDriver;
	private string $id;
	private $lastSearch;

	public function __construct() {
		parent::__construct(false);
		global $interface;

		$requestedId = $_REQUEST['id'] ?? '';
		$this->id = is_numeric($requestedId) ? (string)$requestedId : '';
		$interface->assign('id', $this->id);

		$this->recordDriver = new OmekaRecordDriver($this->id);
	}

	function launch() {
		global $interface;
		global $enabledModules;

		$canShowRecord = array_key_exists('Omeka', $enabledModules) && $this->recordDriver->isValid();
		if (!$canShowRecord) {
			$this->display('../Record/invalidRecord.tpl', 'Invalid Record', '');
			die();
		}

		$interface->assign('recordDriver', $this->recordDriver);
		$interface->assign('holdingsSummary', $this->recordDriver->getStatusSummary());
		$interface->assign('actions', $this->recordDriver->getRecordActions());

		$this->lastSearch = $_SESSION['lastSearchURL'] ?? false;
		$interface->assign('lastSearch', $this->lastSearch);

		global $library;
		$groupedWorkDisplaySettings = $library->getGroupedWorkDisplaySettings();
		foreach ($groupedWorkDisplaySettings->showInMainDetails as $detailOption) {
			$interface->assign($detailOption, true);
		}

		$interface->assign('moreDetailsOptions', $this->recordDriver->getMoreDetailsOptions());

		$interface->assign('semanticData', json_encode($this->recordDriver->getSemanticData()));

		$_SESSION['returnToAction'] = $this->id;
		$_SESSION['returnToModule'] = 'Omeka';

		$this->display('full-record.tpl', htmlspecialchars($this->recordDriver->getTitle()), '', false);
	}

	function getBreadcrumbs(): array {
		$breadcrumbs = [];
		if (!empty($this->lastSearch)) {
			$breadcrumbs[] = new Breadcrumb($this->lastSearch, 'History & Archives Search Results');
		}
		if ($this->recordDriver->isValid()) {
			$breadcrumbs[] = new Breadcrumb('', htmlspecialchars($this->recordDriver->getTitle()), false);
		}
		return $breadcrumbs;
	}
}
