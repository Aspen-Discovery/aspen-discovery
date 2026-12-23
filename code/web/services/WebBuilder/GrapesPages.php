<?php
require_once ROOT_DIR . '/services/Admin/ObjectEditor.php';
require_once ROOT_DIR . '/sys/WebBuilder/GrapesPage.php';

class WebBuilder_GrapesPages extends ObjectEditor {
	function getObjectType(): string {
		return 'GrapesPage';
	}

	function getToolName(): string {
		return 'GrapesPages';
	}

	function getModule(): string {
		return 'WebBuilder';
	}

	function getPageTitle(): string {
		return 'Grapes Web Builder Pages';
	}

	function getAllObjects(int $page, int $recordsPerPage): array {
		$object = new GrapesPage();
		$object->orderBy($this->getSort());
		$this->applyFilters($object);
		$object->limit(($page - 1) * $recordsPerPage, $recordsPerPage);
		$userHasExistingObjects = true;
		if (!UserAccount::userHasPermission('Administer All Grapes Pages')) {
			$userHasExistingObjects = $this->limitToObjectsForLibrary($object, 'LibraryGrapesPage', 'grapesPageId');
		}
		$objectList = [];
		if ($userHasExistingObjects) {
			$object->find();
			while ($object->fetch()) {
				$objectList[$object->id] = clone $object;
			}
		}
		return $objectList;
	}

	function getDefaultSort(): string {
		return 'title asc';
	}

	function getObjectStructure($context = ''): array {
		return GrapesPage::getObjectStructure($context);
	}

	function getPrimaryKeyColumn(): string {
		return 'id';
	}

	function getIdKeyColumn(): string {
		return 'id';
	}

	function getAdditionalObjectActions(?DataObject $existingObject): array {
		if (!($existingObject instanceof GrapesPage)) {
			return [];
		}
		if (empty($existingObject->id)) {
			return [
				[
					'text' => 'Open Editor',
					'disabled' => true,
					'disabledReason' => 'Save this page to open it in the editor',
				],
			];
		}
		return [
			[
				'text' => 'Open Editor',
				'url' => '/WebBuilder/GrapesJSEditor?objectAction=edit&id=' . $existingObject->id . '&templateId=' . $existingObject->templatesSelect,
			],
		];
	}

	function getInstructions(): string {
		return 'https://aspen-discovery.atlassian.net/wiki/spaces/Help/pages/232488971/Grapes+Pages';
	}

	function getInitializationJs(): string {
		return 'AspenDiscovery.WebBuilder.updateWebBuilderFields()';
	}

	function getBreadcrumbs(): array {
		$breadcrumbs = [];
		$breadcrumbs[] = new Breadcrumb('/Admin/Home', 'Administration Home');
		$breadcrumbs[] = new Breadcrumb('/Admin/Home#web_builder', 'Web Builder');
		$breadcrumbs[] = new Breadcrumb('/WebBuilder/GrapesPages', 'Grapes Pages');
		return $breadcrumbs;
	}

	public function getViewPermissions() : array {
		return [
			'Administer All Grapes Pages',
			'Administer Library Grapes Pages',
		];
	}

	function canBatchEdit(): bool {
		return false;
	}

 
	function getActiveAdminSection(): string {
		return 'web_builder';
	}

	public function canAddNew() : bool {
    	return true;
	}

	public function canCopy() : bool {
		return true;
	}

	public function canDelete() : bool {
    	return true;
	}

	public function canExportToCSV() : bool {
    	return false;
	}

	public function hasRecordLocking() : bool {
		return true;
	}

	public function getRequiredModule(): ?string {
		return 'Web Builder';
	}
}