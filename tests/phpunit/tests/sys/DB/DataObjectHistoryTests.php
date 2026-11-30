<?php
namespace sys\DB;

use PHPUnit\Framework\Attributes\DataProvider;
use PHPUnit\Framework\TestCase;

class HistoryTrackingMockDataObject extends \DataObject {
	public $__table = 'history_tracking_mock';
	public $id;
	public $plainField;
	public $secretField;

	function getEncryptedFieldNames(): array {
		return ['secretField'];
	}

	//Expose the protected method so each rule can be checked directly
	public function historyTrackingMode(string $propertyName, array $propertyStructure): string {
		return $this->getHistoryTrackingMode($propertyName, $propertyStructure);
	}
}

class DataObjectHistoryTests extends TestCase {

	protected function tearDown(): void {
		global $aspen_db;
		$aspen_db->exec("DELETE FROM object_history WHERE objectType = " . $aspen_db->quote(HistoryTrackingMockDataObject::class));
		parent::tearDown();
	}

	public static function trackingModeProvider(): array {
		return [
			'plain text is tracked in full' => ['plainField', ['type' => 'text'], \DataObject::HISTORY_FULL],
			'password is skipped' => ['plainField', ['type' => 'password'], \DataObject::HISTORY_SKIP],
			'stored password is skipped' => ['plainField', ['type' => 'storedPassword'], \DataObject::HISTORY_SKIP],
			'encrypted text hides values' => ['secretField', ['type' => 'text'], \DataObject::HISTORY_CHANGED_ONLY],
			'encrypted password is still skipped' => ['secretField', ['type' => 'storedPassword'], \DataObject::HISTORY_SKIP],
			'explicit setting overrides password' => ['plainField', ['type' => 'password', 'trackHistory' => \DataObject::HISTORY_CHANGED_ONLY], \DataObject::HISTORY_CHANGED_ONLY],
			'explicit setting overrides encryption' => ['secretField', ['type' => 'text', 'trackHistory' => \DataObject::HISTORY_FULL], \DataObject::HISTORY_FULL],
			'explicit skip on plain text' => ['plainField', ['type' => 'text', 'trackHistory' => \DataObject::HISTORY_SKIP], \DataObject::HISTORY_SKIP],
			'empty setting falls through to defaults' => ['secretField', ['type' => 'text', 'trackHistory' => ''], \DataObject::HISTORY_CHANGED_ONLY],
		];
	}

	#[DataProvider('trackingModeProvider')]
	public function testHistoryTrackingMode(string $propertyName, array $propertyStructure, string $expectedMode): void {
		$object = new HistoryTrackingMockDataObject();
		$this->assertSame($expectedMode, $object->historyTrackingMode($propertyName, $propertyStructure));
	}

	public static function recordedHistoryProvider(): array {
		return [
			'full history keeps values' => ['plainField', ['type' => 'text'], 'old', 'new', 'old', 'new'],
			'changed only hides values' => ['secretField', ['type' => 'text'], 'old', 'new', 'Old Value hidden', 'New Value hidden'],
			'changed only shows a value being set' => ['secretField', ['type' => 'text'], '', 'new', '', 'New Value hidden'],
			'changed only shows a value being cleared' => ['secretField', ['type' => 'text'], 'old', '', 'Old Value hidden', ''],
		];
	}

	#[DataProvider('recordedHistoryProvider')]
	public function testRecordedHistoryValues(string $propertyName, array $propertyStructure, string $oldValue, string $newValue, string $expectedOld, string $expectedNew): void {
		$history = $this->setPropertyAndGetHistory($propertyName, $propertyStructure, $oldValue, $newValue);
		$this->assertNotNull($history, 'Expected a history row to be written');
		$this->assertSame($expectedOld, $history->oldValue);
		$this->assertSame($expectedNew, $history->newValue);
	}

	public function testSkippedFieldWritesNoHistory(): void {
		$this->assertNull($this->setPropertyAndGetHistory('plainField', ['type' => 'password'], 'old', 'new'));
	}

	public function testNullStructureWritesNoHistory(): void {
		$this->assertNull($this->setPropertyAndGetHistory('plainField', null, 'old', 'new'));
	}

	private function setPropertyAndGetHistory(string $propertyName, ?array $propertyStructure, string $oldValue, string $newValue): ?\DataObjectHistory {
		$object = new HistoryTrackingMockDataObject();
		$object->id = 1;
		$object->$propertyName = $oldValue;
		$object->setProperty($propertyName, $newValue, $propertyStructure);
		
		$history = new \DataObjectHistory();
		$history->objectType = HistoryTrackingMockDataObject::class;
		$history->objectId = 1;
		return $history->find(true) ? $history : null;
	}
}
