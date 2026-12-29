<?php
namespace sys\Util;

use PHPUnit\Framework\Attributes\DataProvider;
use PHPUnit\Framework\TestCase;

class HolidayBatchUpdateUtilsTests extends TestCase {
	// Library or location codes keyed by id, set up like a Sierra consortium where some codes are prefixes of others
	const CODES = [
		1 => '1',
		2 => '10',
		3 => '12',
		4 => '13',
		5 => '8',
		6 => '83',
		7 => '89',
		8 => 'mpl',
		9 => '',
		10 => null,
	];

	public function __construct(string $name) {
		parent::__construct($name);
		require_once __DIR__ . '/../../../../../code/web/sys/Utils/HolidayBatchUpdateUtils.php';
	}

	public static function codeMatchProvider(): array {
		return [
			'exact single digit does not match longer codes' => ['1', [1]],
			'exact single digit 8 does not match 83 or 89'  => ['8', [5]],
			'exact two digit code'                          => ['10', [2]],
			'star matches the code and longer codes'        => ['1*', [1, 2, 3, 4]],
			'star after a full code'                        => ['10*', [2]],
			'question marks match blank padding'            => ['1????', [1, 2, 3, 4]],
			'question mark is one character or padding'    => ['8?', [5, 6, 7]],
			'all locations'                                 => ['?????', [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]],
			'text code'                                     => ['mpl', [8]],
			'match is case-insensitive'                     => ['MPL', [8]],
			'sierra style code with no aspen match'         => ['1a*', []],
			'unknown code'                                  => ['99', []],
			'regex end anchor is treated as text'           => ['1$', []],
			'regex characters are treated as text'          => ['(1', []],
			'slash is treated as text'                      => ['1/', []],
		];
	}

	#[DataProvider('codeMatchProvider')]
	public function testGetCodeMatches(string $sierraCode, array $expectedIds): void {
		$this->assertSame($expectedIds, \HolidayBatchUpdateUtils::getCodeMatches($sierraCode, self::CODES));
	}

	public function testGetCodeMatchesSkipsBlankCodesUnlessAllLocations(): void {
		$this->assertSame([], \HolidayBatchUpdateUtils::getCodeMatches('*', [1 => '', 2 => null]));
		$this->assertSame([1, 2], \HolidayBatchUpdateUtils::getCodeMatches('?????', [1 => '', 2 => null]));
	}

	public static function holidayDateProvider(): array {
		return [
			'month and day uses the default year'      => ['11/27', 2026, '2026-11-27'],
			'month and day without leading zeros'      => ['1/5', 2026, '2026-01-05'],
			'month and day with a dash'                => ['12-24', 2026, '2026-12-24'],
			'default year can be next year'            => ['01/18', 2027, '2027-01-18'],
			'four digit year overrides default year'   => ['01/01/2027', 2026, '2027-01-01'],
			'two digit year'                           => ['07/04/27', 2026, '2027-07-04'],
			'iso date'                                 => ['2027-12-31', 2026, '2027-12-31'],
			'leap day in a leap year'                  => ['02/29', 2028, '2028-02-29'],
			'leap day in a non-leap year is invalid'   => ['02/29', 2027, null],
			'invalid month and day'                    => ['13/40', 2026, null],
			'invalid day of month'                     => ['04/31', 2026, null],
			'day of week is not a date'                => ['sun', 2026, null],
			'text is not a date'                       => ['closed', 2026, null],
			'three part year is not valid'             => ['01/01/202', 2026, null],
		];
	}

	#[DataProvider('holidayDateProvider')]
	public function testParseHolidayDate(string $holidayDate, int $defaultYear, ?string $expected): void {
		$this->assertSame($expected, \HolidayBatchUpdateUtils::parseHolidayDate($holidayDate, $defaultYear));
	}

	public static function sierraHolidayDataProvider(): array {
		return [
			'two spaces between code and date' => ["10  11/27", [['10', '11/27']]],
			'comma between code and date'      => ["10, 11/27", [['10', '11/27']]],
			'single space between code and date' => ["10 11/27", [['10', '11/27']]],
			'tab between code and date'        => ["10\t11/27", [['10', '11/27']]],
			'row number prefix is skipped'     => ["1  10*  11/27", [['10*', '11/27']]],
			'blank lines are skipped'          => ["10  11/27\n\n\r\n8  12/24", [['10', '11/27'], ['8', '12/24']]],
			'line without a date is skipped'   => ["10", []],
			'day of week line'                 => ["83  sun", [['83', 'sun']]],
		];
	}

	#[DataProvider('sierraHolidayDataProvider')]
	public function testParseSierraHolidayData(string $holidayInformation, array $expectedRows): void {
		$this->assertSame($expectedRows, \HolidayBatchUpdateUtils::parseSierraHolidayData($holidayInformation));
	}

	public function testGetDatesForDayOfWeekUsesTheRequestedYear(): void {
		$sundays = \HolidayBatchUpdateUtils::getDatesForDayOfWeek('sun', 2027);
		$this->assertCount(52, $sundays);
		$this->assertSame('2027-01-03', $sundays[0]);
		$this->assertSame('2027-12-26', end($sundays));
		foreach ($sundays as $sunday) {
			$this->assertSame('2027', substr($sunday, 0, 4));
			$this->assertSame('0', date('w', strtotime($sunday)));
		}
	}

	public function testGetDatesForDayOfWeekIncludesAFifthThursday(): void {
		// 2026 starts on a Thursday, so it has 53 Thursdays
		$thursdays = \HolidayBatchUpdateUtils::getDatesForDayOfWeek('thu', 2026);
		$this->assertCount(53, $thursdays);
		$this->assertSame('2026-01-01', $thursdays[0]);
		$this->assertSame('2026-12-31', end($thursdays));
	}
}
