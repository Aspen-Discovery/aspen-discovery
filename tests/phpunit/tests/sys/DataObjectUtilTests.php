<?php
namespace sys;

use PHPUnit\Framework\Attributes\DataProvider;
use PHPUnit\Framework\TestCase;

class MockDataObject extends \DataObject {
	public $__table = 'mock_data_object';
	public $id;
	public $fileContents;

	//Don't write DataObjectHistory rows to the database while testing
	function objectHistoryEnabled(): bool {
		return false;
	}
}

class OneToManyParentMockDataObject extends \DataObject {
	public $__table = 'one_to_many_parent_mock';
	public $id;
	public $children;
}

class OneToManyChildMockDataObject extends \DataObject {
	public $__table = 'one_to_many_child_mock';
	public $id;
	public $name;
	public $locationIds = [];

	//Only the history written for the parent object is being tested
	function objectHistoryEnabled(): bool {
		return false;
	}
}

class DataObjectUtilTests extends TestCase {
	private array $property = [
		'property' => 'fileContents',
		'type' => 'file',
		'readContents' => true,
		'validExtensions' => ['json'],
	];
	private array $tempFiles = [];
	private $originalErrorHandling;

	protected function setUp(): void {
		$_REQUEST = [];
		$_FILES = [];
		global $errorHandlingEnabled;
		$this->originalErrorHandling = $errorHandlingEnabled ?? null;
		//AspenError::raiseError() normally renders an error page and exits, which would stop PHPUnit
		$errorHandlingEnabled = -1;
	}

	protected function tearDown(): void {
		$_REQUEST = [];
		$_FILES = [];
		global $errorHandlingEnabled;
		$errorHandlingEnabled = $this->originalErrorHandling;
		foreach ($this->tempFiles as $tempFile) {
			@unlink($tempFile);
		}
		global $aspen_db;
		$aspen_db->exec("DELETE FROM object_history WHERE objectType = " . $aspen_db->quote(OneToManyParentMockDataObject::class));
	}

	private function createObject(): MockDataObject {
		$object = new MockDataObject();
		$object->fileContents = 'existing';
		return $object;
	}

	private function uploadFile(string $name, string $contents, int $error = UPLOAD_ERR_OK): void {
		$tmpName = tempnam(sys_get_temp_dir(), 'aspen_test_');
		file_put_contents($tmpName, $contents);
		$this->tempFiles[] = $tmpName;
		$_FILES['fileContents'] = [
			'name' => $name,
			'type' => 'application/json',
			'tmp_name' => $tmpName,
			'error' => $error,
			'size' => strlen($contents),
		];
	}

	private function process(MockDataObject $object): void {
		\DataObjectUtil::processProperty($object, $this->property, null);
	}

	public function testRemoveCheckboxClearsValue(): void {
		$object = $this->createObject();
		$_REQUEST['removefileContents'] = 'on';
		$this->uploadFile('account.json', '{"new":true}');
		$this->process($object);
		$this->assertSame('', $object->fileContents);
	}

	public function testMissingFileKeepsExistingValue(): void {
		$object = $this->createObject();
		$this->process($object);
		$this->assertSame('existing', $object->fileContents);
	}

	public function testNoFileChosenKeepsExistingValue(): void {
		$object = $this->createObject();
		$this->uploadFile('', '', UPLOAD_ERR_NO_FILE);
		$this->process($object);
		$this->assertSame('existing', $object->fileContents);
	}

	public function testUploadErrorKeepsExistingValue(): void {
		$object = $this->createObject();
		$this->uploadFile('account.json', '{"new":true}', UPLOAD_ERR_INI_SIZE);
		$this->process($object);
		$this->assertSame('existing', $object->fileContents);
	}

	public function testInvalidExtensionKeepsExistingValue(): void {
		$object = $this->createObject();
		$this->uploadFile('account.txt', '{"new":true}');
		$this->process($object);
		$this->assertSame('existing', $object->fileContents);
	}

	public function testUnreadableFileKeepsExistingValue(): void {
		$object = $this->createObject();
		$_FILES['fileContents'] = [
			'name' => 'account.json',
			'type' => 'application/json',
			'tmp_name' => sys_get_temp_dir() . '/aspen_test_does_not_exist',
			'error' => UPLOAD_ERR_OK,
			'size' => 0,
		];
		$this->process($object);
		$this->assertSame('existing', $object->fileContents);
	}

	public function testValidFileStoresTrimmedContents(): void {
		$object = $this->createObject();
		$this->uploadFile('Account.JSON', "  {\"type\":\"service_account\"}\n");
		$this->process($object);
		$this->assertSame('{"type":"service_account"}', $object->fileContents);
	}

	public static function oneToManyHistoryProvider(): array {
		return [
			'multi-select values are added' => ['locationIds', [], ['1' => '1', '2' => '2'], '', '1,2'],
			'multi-select values are changed' => ['locationIds', ['1' => '1', '2' => '2'], ['2' => '2', '3' => '3'], '1,2', '2,3'],
			'multi-select values are cleared' => ['locationIds', ['1' => '1'], null, '1', ''],
			'text is changed' => ['name', 'old', 'new', 'old', 'new'],
		];
	}

	#[DataProvider('oneToManyHistoryProvider')]
	public function testOneToManyChangesAreRecordedInHistory(string $subPropertyName, mixed $oldValue, mixed $newValue, string $expectedOld, string $expectedNew): void {
		$child = new OneToManyChildMockDataObject();
		$child->id = 5;
		$child->$subPropertyName = $oldValue;
		$parent = new OneToManyParentMockDataObject();
		$parent->id = 1;
		$parent->children = [5 => $child];

		$_REQUEST['childrenId'] = [5 => '5'];
		if ($newValue !== null) {
			$_REQUEST['children_' . $subPropertyName] = [5 => $newValue];
		}

		$warnings = [];
		set_error_handler(function (int $level, string $message) use (&$warnings): bool {
			$warnings[] = $message;
			return true;
		}, E_WARNING);
		try {
			\DataObjectUtil::processProperty($parent, $this->oneToManyProperty($subPropertyName), null);
		} finally {
			restore_error_handler();
		}
		$this->assertSame([], $warnings);

		$history = new \DataObjectHistory();
		$history->objectType = OneToManyParentMockDataObject::class;
		$history->objectId = 1;
		$this->assertTrue($history->find(true), 'Expected a history row to be written');
		$this->assertSame($expectedOld, $history->oldValue);
		$this->assertSame($expectedNew, $history->newValue);
	}

	private function oneToManyProperty(string $subPropertyName): array {
		$subProperty = ['property' => $subPropertyName, 'type' => 'text'];
		if ($subPropertyName == 'locationIds') {
			$subProperty['type'] = 'multiSelect';
			$subProperty['listStyle'] = 'checkboxList';
		}
		return [
			'property' => 'children',
			'type' => 'oneToMany',
			'subObjectType' => OneToManyChildMockDataObject::class,
			'structure' => [$subPropertyName => $subProperty],
			'sortable' => false,
		];
	}
}
