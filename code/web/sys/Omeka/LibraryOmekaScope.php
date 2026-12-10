<?php
/** @noinspection PhpMissingFieldTypeInspection */
require_once ROOT_DIR . '/sys/Omeka/OmekaScopeLink.php';

class LibraryOmekaScope extends OmekaScopeLink {
	public $__table = 'library_omeka_scopes';
	public $libraryId;

	protected function getOwnerId() {
		return $this->libraryId;
	}

	static $_objectStructure = [];
	static function getObjectStructure(string $context = ''): array {
		if (isset(self::$_objectStructure[$context])) {
			return self::$_objectStructure[$context];
		}

		$libraryList = Library::getLibraryList(!UserAccount::userHasPermission('Administer All Libraries'));
		$allLibraryList = Library::getLibraryList(false);

		require_once ROOT_DIR . '/sys/Omeka/OmekaScope.php';
		$structure = [
			'id' => [
				'property' => 'id',
				'type' => 'label',
				'label' => 'Id',
				'description' => 'The unique id',
			],
			'omekaScopeId' => [
				'property' => 'omekaScopeId',
				'type' => 'enum',
				'values' => OmekaScope::getScopeListWithSettingNames(),
				'label' => 'Omeka Scope',
				'description' => 'The scope to add to the library',
				'required' => true,
			],
			'libraryId' => [
				'property' => 'libraryId',
				'type' => 'enum',
				'allValues' => $allLibraryList,
				'values' => $libraryList,
				'label' => 'Library',
				'description' => 'The id of a library',
			],
		];

		self::$_objectStructure[$context] = $structure;
		return self::$_objectStructure[$context];
	}
}
