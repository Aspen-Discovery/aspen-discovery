<?php
/** @noinspection PhpMissingFieldTypeInspection */
require_once ROOT_DIR . '/sys/Omeka/OmekaScopeLink.php';

class LocationOmekaScope extends OmekaScopeLink {
	public $__table = 'location_omeka_scopes';
	public $locationId;

	protected function getOwnerId() {
		return $this->locationId;
	}

	static $_objectStructure = [];
	static function getObjectStructure(string $context = ''): array {
		if (isset(self::$_objectStructure[$context])) {
			return self::$_objectStructure[$context];
		}

		require_once ROOT_DIR . '/sys/Omeka/OmekaScope.php';
		$omekaScopes = [-1 => 'All Omeka Content for parent library'] + OmekaScope::getScopeListWithSettingNames();

		$allLocationsList = Location::getLocationList(false);
		if (!UserAccount::userHasPermission('Administer All Libraries')) {
			$locationsList = Location::getLocationList(true);
		} else {
			$locationsList = $allLocationsList;
		}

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
				'values' => $omekaScopes,
				'label' => 'Omeka Scope',
				'description' => 'The scope to add to the location',
				'required' => true,
			],
			'locationId' => [
				'property' => 'locationId',
				'type' => 'enum',
				'allValues' => $allLocationsList,
				'values' => $locationsList,
				'label' => 'Location',
				'description' => 'The Location to associate the scope to',
				'required' => true,
			],
		];

		self::$_objectStructure[$context] = $structure;
		return self::$_objectStructure[$context];
	}
}
