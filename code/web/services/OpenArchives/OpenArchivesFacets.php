<?php
require_once ROOT_DIR . '/Action.php';
require_once ROOT_DIR . '/services/Admin/ObjectEditor.php';
require_once ROOT_DIR . '/sys/OpenArchives/OpenArchivesFacetGroup.php';

class OpenArchives_OpenArchivesFacets extends ObjectEditor {
	function getObjectType(): string {
		return 'OpenArchivesFacetGroup';
	}

	function getToolName(): string {
		return 'OpenArchivesFacets';
	}

	function getModule(): string {
		return 'OpenArchives';
	}

	function getPageTitle(): string {
		return 'Open Archives Facets';
	}

	function getAllObjects(int $page, int $recordsPerPage): array {
		$object = new OpenArchivesFacetGroup();
		$object->orderBy($this->getSort());
		$this->applyFilters($object);
		$object->limit(($page - 1) * $recordsPerPage, $recordsPerPage);
		if (!UserAccount::userHasPermission('Administer All Open Archives Facet Settings')) {
			$libraries = Library::getLibraryListAsObjects(true);
			$validSettings = [];
			foreach ($libraries as $tmpLibrary) {
				$validSettings[] = $tmpLibrary->openArchivesFacetSettingId;
			}

            $object->whereAddIn('id', $validSettings, false);
		}
		$object->find();
		$list = [];
		while ($object->fetch()) {
			$list[$object->id] = clone $object;
		}
		return $list;
	}

	function getDefaultSort(): string {
		return 'name asc';
	}

	function getObjectStructure($context = ''): array {
		return OpenArchivesFacetGroup::getObjectStructure($context);
	}

	function getPrimaryKeyColumn(): string {
		return 'id';
	}

	function getIdKeyColumn(): string {
		return 'id';
	}

	function getInstructions(): string {
		return 'https://aspen-discovery.atlassian.net/wiki/spaces/Help/pages/381648900/Facets';
	}

	function getBreadcrumbs(): array {
		$breadcrumbs = [];
		$breadcrumbs[] = new Breadcrumb('/Admin/Home', 'Administration Home');
        $breadcrumbs[] = new Breadcrumb('/Admin/Home#open_archives', 'Open Archives');
		$breadcrumbs[] = new Breadcrumb('/OpenArchives/OpenArchivesFacets', 'Open Archives Facets');
		return $breadcrumbs;
	}

	function getActiveAdminSection(): string {
		return 'open_archives';
	}

	public function getViewPermissions() : array {
		return [
			'Administer All Open Archives Facet Settings',
			'Administer Library Open Archives Facet Settings',
		];
	}

	function canBatchEdit(): bool {
		return UserAccount::userHasPermission([
            'Administer All Open Archives Facet Settings',
		]);
	}

	public function getRequiredModule(): ?string {
		global $enabledModules;
		$onlyOmekaUsesTheIndex = !array_key_exists('Open Archives', $enabledModules) && array_key_exists('Omeka', $enabledModules);
		if ($onlyOmekaUsesTheIndex) {
			return 'Omeka';
		}
		return 'Open Archives';
	}
}