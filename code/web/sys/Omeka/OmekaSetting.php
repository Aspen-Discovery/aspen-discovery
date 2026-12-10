<?php /** @noinspection PhpMissingFieldTypeInspection */
require_once ROOT_DIR . '/sys/Omeka/OmekaScope.php';

class OmekaSetting extends DataObject {
	public $__table = 'omeka_settings';
	public $id;
	public $name;
	public $baseUrl;
	public $apiVersion;
	public $siteSlug;
	public $apiKeyIdentity;
	public $apiKeyCredential;
	public $indexFileMetadata;
	public $runFullUpdate;
	/** @noinspection PhpUnused */
	public $lastUpdateOfChangedRecords;
	/** @noinspection PhpUnused */
	public $lastUpdateOfAllRecords;

	private $_scopes;

	public function getEncryptedFieldNames(): array {
		return ['apiKeyCredential'];
	}

	static $_objectStructure = [];
	static function getObjectStructure(string $context = ''): array {
		if (isset(self::$_objectStructure[$context])) {
			return self::$_objectStructure[$context];
		}

		$omekaScopeStructure = OmekaScope::getObjectStructure($context);
		unset($omekaScopeStructure['settingId']);

		$structure = [
			'id' => [
				'property' => 'id',
				'type' => 'label',
				'label' => 'Id',
				'description' => 'The unique id',
			],
			'name' => [
				'property' => 'name',
				'type' => 'text',
				'label' => 'Name',
				'description' => 'The name for the setting',
				'maxLength' => 100,
				'required' => true,
			],
			'baseUrl' => [
				'property' => 'baseUrl',
				'type' => 'url',
				'label' => 'Base URL',
				'description' => 'The URL of the Omeka server, without the /api suffix',
				'maxLength' => 255,
				'required' => true,
			],
			'apiVersion' => [
				'property' => 'apiVersion',
				'type' => 'enum',
				'label' => 'Omeka Version',
				'values' => [
					's' => 'Omeka S',
					'classic' => 'Omeka Classic',
				],
				'description' => 'The version of Omeka running on the server',
				'default' => 's',
				'onchange' => 'return AspenDiscovery.Admin.updateOmekaFields();',
			],
			'siteSlug' => [
				'property' => 'siteSlug',
				'type' => 'text',
				'label' => 'Site Slug',
				'description' => 'The slug of the Omeka S site used to build public links to items. Records have no View Online link without it. Not used for Omeka Classic.',
				'maxLength' => 100,
			],
			'apiKeyIdentity' => [
				'property' => 'apiKeyIdentity',
				'type' => 'text',
				'label' => 'API Key Identity',
				'description' => 'The key_identity value for the Omeka S API. Not used for Omeka Classic. Leave blank for anonymous access to public items.',
				'maxLength' => 255,
			],
			'apiKeyCredential' => [
				'property' => 'apiKeyCredential',
				'type' => 'storedPassword',
				'label' => 'API Key Credential',
				'description' => 'The key_credential value for the Omeka S API or the API key for Omeka Classic. Leave blank for anonymous access to public items.',
				'maxLength' => 255,
				'hideInLists' => true,
			],
			'indexFileMetadata' => [
				'property' => 'indexFileMetadata',
				'type' => 'checkbox',
				'label' => 'Include file metadata in search',
				'description' => 'Make the Dublin Core metadata of each file attached to an item, such as titles and descriptions, searchable along with the item\'s own. Files are always listed on the record page. Leave unchecked when file titles are only filenames or page numbers. A change runs a full update on the next pass.',
				'default' => 1,
			],
			'runFullUpdate' => [
				'property' => 'runFullUpdate',
				'type' => 'checkbox',
				'label' => 'Run Full Update',
				'description' => 'Whether or not a full update of all records should be done on the next pass of indexing',
				'default' => 0,
			],

			'lastUpdateOfChangedRecords' => [
				'property' => 'lastUpdateOfChangedRecords',
				'type' => 'timestamp',
				'label' => 'Last Update of Changed Records',
				'description' => 'The timestamp when just changes were loaded',
				'default' => 0,
				'readOnly' => true,
			],
			'lastUpdateOfAllRecords' => [
				'property' => 'lastUpdateOfAllRecords',
				'type' => 'timestamp',
				'label' => 'Last Update of All Records',
				'description' => 'The timestamp when all records were loaded',
				'default' => 0,
				'readOnly' => true,
			],

			'scopes' => [
				'property' => 'scopes',
				'type' => 'oneToMany',
				'label' => 'Scopes',
				'description' => 'Define scopes for the settings',
				'keyThis' => 'id',
				'keyOther' => 'settingId',
				'subObjectType' => 'OmekaScope',
				'structure' => $omekaScopeStructure,
				'sortable' => false,
				'storeDb' => true,
				'allowEdit' => true,
				'canEdit' => true,
				'canAddNew' => true,
				'canDelete' => true,
				'additionalOneToManyActions' => [],
			],
		];

		self::$_objectStructure[$context] = $structure;
		return self::$_objectStructure[$context];
	}

	public function __toString() {
		return "$this->name ($this->baseUrl)";
	}

	public function updateStructureForEditingObject($structure): array {
		if ($this->apiVersion != 'classic') {
			return $structure;
		}
		$structure['siteSlug']['hiddenByDefault'] = true;
		$structure['apiKeyIdentity']['hiddenByDefault'] = true;
		return $structure;
	}

	public function update(string $context = '') : int|bool {
		if ($this->hasIndexedDataChanged()) {
			$this->flagFullUpdate();
		}
		$ret = parent::update();
		if ($ret === FALSE) {
			return $ret;
		}
		$this->saveScopes();
		return $ret;
	}

	private function flagFullUpdate(): void {
		$this->runFullUpdate = 1;
		$updateWritesChangedFieldsOnly = !empty($this->_changedFields);
		if ($updateWritesChangedFieldsOnly) {
			$this->_changedFields[] = 'runFullUpdate';
		}
	}

	private function hasIndexedDataChanged(): bool {
		if (empty($this->id)) {
			return false;
		}
		$storedSetting = new OmekaSetting();
		$storedSetting->id = $this->id;
		if (!$storedSetting->find(true)) {
			return false;
		}
		foreach (['indexFileMetadata', 'baseUrl', 'siteSlug', 'apiVersion'] as $field) {
			if ($storedSetting->$field != $this->$field) {
				return true;
			}
		}
		return false;
	}

	public function requestFullUpdate(): void {
		$this->runFullUpdate = 1;
		$this->_changedFields = ['runFullUpdate'];
		$this->update();
	}

	public static function requestFullUpdateForSetting($settingId): void {
		if (empty($settingId)) {
			return;
		}
		$setting = new OmekaSetting();
		$setting->id = $settingId;
		if (!$setting->find(true)) {
			return;
		}
		$setting->requestFullUpdate();
	}

	public function insert(string $context = '') : int|bool {
		$ret = parent::insert();
		if ($ret === FALSE) {
			return $ret;
		}
		if (empty($this->_scopes)) {
			$allScope = new OmekaScope();
			$allScope->settingId = $this->id;
			$allScope->name = "All Records";
			$allScope->includeAllItemSets = 1;
			$this->_scopes = [$allScope];
		}
		$this->saveScopes();
		return $ret;
	}

	public function delete(bool $useWhere = false, bool $hardDelete = false) : bool|int {
		$deletingSingleSetting = !$useWhere && !empty($this->id);
		if ($deletingSingleSetting) {
			$this->deleteScopes();
		}
		return parent::delete($useWhere, $hardDelete);
	}

	private function deleteScopes(): void {
		$scope = new OmekaScope();
		$scope->settingId = $this->id;
		$scopes = $scope->fetchAll();
		foreach ($scopes as $scopeToDelete) {
			$scopeToDelete->delete();
		}
	}

	public function saveScopes() : void {
		$hasScopesToSave = isset($this->_scopes) && is_array($this->_scopes);
		if (!$hasScopesToSave) {
			return;
		}
		$this->saveOneToManyOptions($this->_scopes, 'settingId');
		unset($this->_scopes);
	}

	public function __get($name) {
		if ($name != "scopes") {
			return parent::__get($name);
		}
		$scopesAreLoaded = isset($this->_scopes) || !$this->id;
		if ($scopesAreLoaded) {
			return $this->_scopes;
		}
		$this->_scopes = [];
		$scope = new OmekaScope();
		$scope->settingId = $this->id;
		$scope->find();
		while ($scope->fetch()) {
			$this->_scopes[$scope->id] = clone($scope);
		}
		return $this->_scopes;
	}

	public function __set($name, $value) {
		if ($name != "scopes") {
			parent::__set($name, $value);
			return;
		}
		$this->_scopes = $value;
	}
}
