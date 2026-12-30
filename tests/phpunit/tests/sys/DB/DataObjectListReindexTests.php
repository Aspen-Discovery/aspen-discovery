<?php
namespace sys\DB;

require_once __DIR__ . '/../../../../../code/web/sys/Translation/Language.php';
require_once __DIR__ . '/../../../../../code/web/sys/UserLists/ListIndexingSettings.php';
require_once __DIR__ . '/../../../../../code/web/sys/Enrichment/NewYorkTimesSetting.php';

use PHPUnit\Framework\Attributes\DataProvider;
use PHPUnit\Framework\TestCase;

class ListReindexMockDataObject extends \DataObject {
	public $__table = 'list_reindex_mock';
	public $id;
	public $setting;
}

class DataObjectListReindexTests extends TestCase {
	const LAST_CHANGED_UPDATE = 1111;
	const LAST_FULL_UPDATE = 2222;

	private array $originalSettings;
	private ?array $originalSession;

	protected function setUp(): void {
		parent::setUp();
		//Library and Location check permissions when loading their structure, so ignore any login left by another test.
		$this->originalSession = $_SESSION ?? null;
		$_SESSION = [];
		\UserAccount::$isLoggedIn = null;

		global $aspen_db;
		$this->originalSettings = $this->getListIndexingSettings();
		$aspen_db->exec("UPDATE list_indexing_settings SET runFullUpdate = 0, lastUpdateOfChangedLists = " . self::LAST_CHANGED_UPDATE . ", lastUpdateOfAllLists = " . self::LAST_FULL_UPDATE);
	}

	protected function tearDown(): void {
		$_SESSION = $this->originalSession;
		\UserAccount::$isLoggedIn = null;

		global $aspen_db;
		$aspen_db->prepare("UPDATE list_indexing_settings SET runFullUpdate = ?, lastUpdateOfChangedLists = ?, lastUpdateOfAllLists = ?")->execute(array_values($this->originalSettings));
		$aspen_db->exec("DELETE FROM object_history WHERE objectType = " . $aspen_db->quote(ListReindexMockDataObject::class));
		parent::tearDown();
	}

	public static function propertyChangeProvider(): array {
		$listReindex = ['type' => 'enum', 'forcesListReindex' => true];
		return [
			'changed value forces list reindex' => [$listReindex, 2, '3', 1],
			'change from no lists forces list reindex' => [$listReindex, 0, '3', 1],
			'change to no lists forces list reindex' => [$listReindex, 3, '0', 1],
			'same value does not force list reindex' => [$listReindex, '3', '3', 0],
			'same value with a different type does not force list reindex' => [$listReindex, 3, '3', 0],
			'property without the flag does not force list reindex' => [['type' => 'enum'], 2, '3', 0],
			'property with the flag turned off does not force list reindex' => [['type' => 'enum', 'forcesListReindex' => false], 2, '3', 0],
			'missing structure does not force list reindex' => [null, 2, '3', 0],
		];
	}

	#[DataProvider('propertyChangeProvider')]
	public function testPropertyChangeForcesListReindex(?array $propertyStructure, mixed $oldValue, mixed $newValue, int $expectedRunFullUpdate): void {
		$object = new ListReindexMockDataObject();
		$object->id = 1;
		$object->setting = $oldValue;
		$object->setProperty('setting', $newValue, $propertyStructure);

		$this->assertEquals($expectedRunFullUpdate, $this->getListIndexingSettings()['runFullUpdate']);
	}

	public static function flaggedSettingProvider(): array {
		return [
			'library public lists to include' => [\Library::class, 'publicListsToInclude'],
			'location public lists to include' => [\Location::class, 'publicListsToInclude'],
			'New York Times API key' => [\NewYorkTimesSetting::class, 'booksApiKey'],
		];
	}

	#[DataProvider('flaggedSettingProvider')]
	public function testFlaggedSettingsForceListReindex(string $className, string $propertyName): void {
		$propertyStructure = $this->findProperty($className::getObjectStructure(), $propertyName);
		$this->assertNotNull($propertyStructure, "$propertyName was not found on $className");

		$object = new $className();
		$object->$propertyName = '2';
		$object->setProperty($propertyName, '3', $propertyStructure);

		$this->assertEquals(1, $this->getListIndexingSettings()['runFullUpdate']);
	}

	public function testForceFullUpdateKeepsIndexerTimestamps(): void {
		\ListIndexingSettings::forceFullUpdate();

		$settings = $this->getListIndexingSettings();
		$this->assertEquals(1, $settings['runFullUpdate']);
		$this->assertEquals(self::LAST_CHANGED_UPDATE, $settings['lastUpdateOfChangedLists']);
		$this->assertEquals(self::LAST_FULL_UPDATE, $settings['lastUpdateOfAllLists']);
	}

	private function getListIndexingSettings(): array {
		global $aspen_db;
		return $aspen_db->query("SELECT runFullUpdate, lastUpdateOfChangedLists, lastUpdateOfAllLists FROM list_indexing_settings")->fetch(\PDO::FETCH_ASSOC);
	}

	//Library and Location nest their properties inside of sections
	private function findProperty(array $structure, string $propertyName): ?array {
		foreach ($structure as $property) {
			if (($property['property'] ?? null) === $propertyName) {
				return $property;
			}
			if (($property['type'] ?? null) === 'section') {
				$found = $this->findProperty($property['properties'], $propertyName);
				if ($found !== null) {
					return $found;
				}
			}
		}
		return null;
	}
}
