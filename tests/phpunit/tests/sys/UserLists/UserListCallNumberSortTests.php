<?php

use PHPUnit\Framework\Attributes\DataProvider;
use PHPUnit\Framework\TestCase;

require_once ROOT_DIR . '/sys/UserLists/UserList.php';

/**
 * Tests that sorting a list by call number returns every list entry, including titles
 * that are only available through Libby (DIS-3333).
 */
class UserListCallNumberSortTests extends TestCase {
	private const LIBBY_SOURCE_ID = 1;
	private const HOOPLA_SOURCE_ID = 2;

	private UserList $list;

	protected function setUp(): void {
		parent::setUp();
		global $aspen_db;
		//Roll back all test data when the test finishes
		$aspen_db->beginTransaction();

		$aspen_db->exec("INSERT INTO user_list (user_id, title, public, defaultSort) VALUES (1, 'PHPUnit Call Number Sort', 1, 'call_number')");
		$this->list = new UserList();
		$this->list->id = $aspen_db->lastInsertId();
		$this->list->user_id = 1;
		$this->list->title = 'PHPUnit Call Number Sort';
		$this->list->defaultSort = 'call_number';
	}

	protected function tearDown(): void {
		global $aspen_db;
		$aspen_db->rollBack();
		parent::tearDown();
	}

	public static function callNumberSortProvider(): array {
		$libby = ['Libby', self::LIBBY_SOURCE_ID];
		$hoopla = ['Online Hoopla', self::HOOPLA_SOURCE_ID];
		return [
			'Libby only title is kept and sorts last' => [
				['libby' => [$libby], 'print' => [['400 ABC', -1]]],
				['print', 'libby'],
			],
			'title with several Libby items appears once' => [
				['libby' => [$libby, $libby], 'print' => [['400 ABC', -1]]],
				['print', 'libby'],
			],
			'title with print and Libby sorts by its print call number' => [
				['last' => [['500 ABC', -1]], 'both' => [$libby, ['400 ABC', -1]], 'first' => [['300 ABC', -1]]],
				['first', 'both', 'last'],
			],
			'Libby and other e-content are both kept' => [
				['libby' => [$libby], 'hoopla' => [$hoopla], 'fiction' => [['FIC ABC', -1]], 'nonfiction' => [['400 ABC', -1]]],
				['nonfiction', 'fiction', 'libby', 'hoopla'],
			],
			'list of only Libby titles is not empty' => [
				['libby1' => [$libby], 'libby2' => [$libby]],
				['libby1', 'libby2'],
			],
			'title without items is kept' => [
				['noItems' => [], 'print' => [['400 ABC', -1]]],
				['print', 'noItems'],
			],
		];
	}

	/**
	 * @param array $works Items for each work on the list, as [call number, eContentSourceId]
	 * @param string[] $expectedOrder
	 */
	#[DataProvider('callNumberSortProvider')]
	public function testCallNumberSortReturnsAllEntries(array $works, array $expectedOrder): void {
		foreach ($works as $name => $items) {
			$this->addWorkToList($name, $items);
		}

		$this->assertSame($expectedOrder, $this->getSortedNames(0, 0));
		$this->assertSame(count($expectedOrder), (int)$this->list->numValidListItems());
	}

	public function testPagesContainEveryEntryOnce(): void {
		$expected = [];
		for ($i = 1; $i <= 3; $i++) {
			$this->addWorkToList("print$i", [["{$i}00 ABC", -1]]);
			$expected[] = "print$i";
		}
		for ($i = 1; $i <= 6; $i++) {
			$this->addWorkToList("libby$i", [['Libby', self::LIBBY_SOURCE_ID]]);
			$expected[] = "libby$i";
		}

		$pageSize = 2;
		$total = (int)$this->list->numValidListItems();
		$this->assertSame(9, $total);
		$found = [];
		for ($start = 0; $start < $total; $start += $pageSize) {
			$page = $this->getSortedNames($start, $pageSize);
			$this->assertNotEmpty($page, "Page starting at $start should not be empty");
			$found = array_merge($found, $page);
		}
		$this->assertSame($expected, $found);
	}

	private function getSortedNames(int $start, int $numItems): array {
		$entries = $this->list->getListEntries('call_number', false, 0, $start, $numItems);
		return array_column($entries['listEntries'], 'title');
	}

	private function addWorkToList(string $name, array $items): void {
		global $aspen_db;
		$permanentId = "phpunit-$name";
		$this->insertRow("INSERT INTO grouped_work (permanent_id, author, grouping_category, full_title) VALUES (?, '', 'book', ?)", [$permanentId, $name]);
		$workId = $aspen_db->lastInsertId();

		foreach ($items as $index => [$callNumber, $eContentSourceId]) {
			$this->insertRow('INSERT INTO grouped_work_records (groupedWorkId, sourceId, recordIdentifier) VALUES (?, 1, ?)', [$workId, "$permanentId-$index"]);
			$recordId = $aspen_db->lastInsertId();
			$this->insertRow('INSERT INTO grouped_work_variation (groupedWorkId, primaryLanguageId, eContentSourceId, formatId, formatCategoryId) VALUES (?, 1, ?, ?, 1)', [$workId, $eContentSourceId, $index + 1]);
			$variationId = $aspen_db->lastInsertId();
			$this->insertRow('INSERT IGNORE INTO indexed_call_number (callNumber) VALUES (?)', [$callNumber]);
			$this->insertRow('INSERT INTO grouped_work_record_items (groupedWorkRecordId, groupedWorkVariationId, itemId, callNumberId) VALUES (?, ?, ?, (SELECT id FROM indexed_call_number WHERE callNumber = ?))', [$recordId, $variationId, "$permanentId-$index", $callNumber]);
		}

		$this->insertRow("INSERT INTO user_list_entry (listId, source, sourceId, title, notes, weight, dateAdded) VALUES (?, 'GroupedWork', ?, ?, '', 0, 0)", [$this->list->id, $permanentId, $name]);
	}

	private function insertRow(string $sql, array $values): void {
		global $aspen_db;
		$aspen_db->prepare($sql)->execute($values);
	}
}
