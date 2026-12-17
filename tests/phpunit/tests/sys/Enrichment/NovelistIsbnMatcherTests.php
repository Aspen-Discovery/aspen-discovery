<?php
namespace sys\Enrichment;

use NovelistIsbnMatcher;
use PHPUnit\Framework\Attributes\DataProvider;
use PHPUnit\Framework\TestCase;

class NovelistIsbnMatcherTests extends TestCase {
	public function __construct(string $name) {
		parent::__construct($name);
		if (!defined('ROOT_DIR')) {
			define('ROOT_DIR', realpath(__DIR__ . '/../../../../../code/web'));
		}
		require_once __DIR__ . '/../../../../../code/web/sys/Enrichment/NovelistIsbnMatcher.php';
	}

	public static function normalizeIsbnProvider(): array {
		return [
			'ISBN-13' => ['9781338356229', '9781338356229'],
			'ISBN-10 is converted to ISBN-13' => ['1338356224', '9781338356229'],
			'ISBN-10 with an X check digit' => ['043942089X', '9780439420891'],
			'lower case x check digit' => ['043942089x', '9780439420891'],
			'hyphens and spaces are ignored' => ['978-1-338-35622-9 ', '9781338356229'],
			'qualifier after the ISBN is ignored' => ['9781338356229 (hardback)', '9781338356229'],
			'too short' => ['12345', ''],
			'ISBN-13 with an X' => ['978133835622X', ''],
			'empty' => ['', ''],
			'null' => [null, ''],
		];
	}

	#[DataProvider('normalizeIsbnProvider')]
	public function testNormalizeIsbn(?string $isbn, string $expected): void {
		$this->assertSame($expected, NovelistIsbnMatcher::normalizeIsbn($isbn));
	}

	public function testNormalizeIsbnsRemovesDuplicatesAndInvalidValues(): void {
		$this->assertSame(
			['9781338356229' => '9781338356229', '9781338356236' => '9781338356236'],
			NovelistIsbnMatcher::normalizeIsbns(['9781338356229', '1338356224', 'not an isbn', '', '9781338356236'])
		);
	}

	public static function sharesIsbnProvider(): array {
		return [
			'same ISBN-13' => [['9781338356229'], ['9781338763065', '9781338356229'], true],
			'ISBN-10 matches the same book as ISBN-13' => [['1338356224'], ['9781338356229'], true],
			'graphic novel ISBNs and chapter book ISBNs' => [['9781338356212', '9781338356229', '9781338356236'], ['9781338763065', '9781667034287', '9781338044485'], false],
			'no ISBNs on one side' => [[], ['9781338356229'], false],
			'only invalid values' => [['abc'], ['abc'], false],
		];
	}

	#[DataProvider('sharesIsbnProvider')]
	public function testSharesIsbn(array $isbns1, array $isbns2, bool $expected): void {
		$this->assertSame($expected, NovelistIsbnMatcher::sharesIsbn($isbns1, $isbns2));
	}

	public static function chooseMatchingWorkProvider(): array {
		$chapterBook = ['9781338763065', '9781667034287', '9781338044485'];
		$graphicNovel = ['9781338356229', '9781338356236'];
		$graphicNovelFromNoveList = ['9781338356212', '9781338356229', '9781338356236'];
		return [
			'stale chapter book row comes first, graphic novel is picked' => [
				['chapter-book-work' => $chapterBook, 'graphic-novel-work' => $graphicNovel],
				$graphicNovelFromNoveList,
				'graphic-novel-work',
			],
			'first matching candidate wins' => [
				['older-graphic-novel-work' => $graphicNovel, 'newer-graphic-novel-work' => $graphicNovel],
				$graphicNovelFromNoveList,
				'older-graphic-novel-work',
			],
			'no candidate shares an ISBN' => [
				['chapter-book-work' => $chapterBook],
				$graphicNovelFromNoveList,
				null,
			],
			'NoveList gave no ISBNs, so the first candidate is used' => [
				['chapter-book-work' => $chapterBook, 'graphic-novel-work' => $graphicNovel],
				[],
				'chapter-book-work',
			],
			'no candidates' => [
				[],
				$graphicNovelFromNoveList,
				null,
			],
		];
	}

	#[DataProvider('chooseMatchingWorkProvider')]
	public function testChooseMatchingWork(array $candidateIsbns, array $novelistIsbns, ?string $expected): void {
		$this->assertSame($expected, NovelistIsbnMatcher::chooseMatchingWork($candidateIsbns, $novelistIsbns));
	}

	public function testChooseMatchingWorkStopsAtTheFirstMatch(): void {
		$loadedWorks = [];
		$candidates = (function () use (&$loadedWorks) {
			foreach (['chapter-book-work' => ['9781338763065'], 'graphic-novel-work' => ['9781338356229'], 'another-work' => ['9781338356236']] as $groupedWorkId => $isbns) {
				$loadedWorks[] = $groupedWorkId;
				yield $groupedWorkId => $isbns;
			}
		})();
		$this->assertSame('graphic-novel-work', NovelistIsbnMatcher::chooseMatchingWork($candidates, ['9781338356229', '9781338356236']));
		$this->assertSame(['chapter-book-work', 'graphic-novel-work'], $loadedWorks);
	}
}
