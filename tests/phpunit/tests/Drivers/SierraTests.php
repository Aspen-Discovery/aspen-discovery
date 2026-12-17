<?php
namespace Drivers;

use PHPUnit\Framework\Attributes\DataProvider;
use PHPUnit\Framework\TestCase;
use ReflectionClass;
use Sierra;

class SierraTests extends TestCase {
	private Sierra $sierra;

	protected function setUp(): void {
		// The constructor needs an account profile, and these methods do not use one.
		$this->sierra = (new ReflectionClass(Sierra::class))->newInstanceWithoutConstructor();
	}

	private function getIdFromSierraLink(?string $link): ?int {
		return (new ReflectionClass(Sierra::class))->getMethod('getIdFromSierraLink')->invoke($this->sierra, $link);
	}

	public static function fineItemLinkProvider(): array {
		return [
			'item link' => ['https://catalog.example.org/iii/sierra-api/v6/items/1234567', 1234567],
			'numeric id' => ['7654321', 7654321],
			'temporary ILL item link that is not a url' => ['not-a-url', null],
			'link ending in a slash' => ['https://catalog.example.org/iii/sierra-api/v6/items/', 0],
			'link with letters at the end' => ['https://catalog.example.org/iii/sierra-api/v6/items/abc', null],
			'ILL item link with @' => ['https://catalog.example.org/iii/sierra-api/v6/items/1234567@abcde', null],
			'empty link' => ['', null],
			'null link' => [null, null],
		];
	}

	#[DataProvider('fineItemLinkProvider')]
	public function testGetIdFromSierraLink(?string $link, ?int $expectedId): void {
		$this->assertSame($expectedId, $this->getIdFromSierraLink($link));
	}

	public static function unusableFineItemLinkProvider(): array {
		return [
			'temporary ILL item link that is not a url' => ['not-a-url'],
			'link ending in a slash' => ['https://catalog.example.org/iii/sierra-api/v6/items/'],
			'ILL item link with @' => ['https://catalog.example.org/iii/sierra-api/v6/items/1234567@abcde'],
			'empty link' => [''],
		];
	}

	#[DataProvider('unusableFineItemLinkProvider')]
	public function testUnusableFineItemLinksDoNotBuildAnItemNumber(string $link): void {
		// getFines() only calls getCheckDigit() when the id is not empty, and shows
		// "Title not available - contact library." otherwise.
		$this->assertEmpty($this->getIdFromSierraLink($link));
	}

	public static function checkDigitProvider(): array {
		return [
			'seven digit item id' => ['1234567', '2'],
			'another seven digit item id' => ['7654321', '3'],
		];
	}

	#[DataProvider('checkDigitProvider')]
	public function testItemNumberFromFineItemLink(string $itemIdShort, string $expectedCheckDigit): void {
		$itemIdFromLink = $this->getIdFromSierraLink("https://catalog.example.org/iii/sierra-api/v6/items/$itemIdShort");
		$this->assertSame($expectedCheckDigit, $this->sierra->getCheckDigit($itemIdFromLink));
		$this->assertSame(".i$itemIdShort$expectedCheckDigit", ".i" . $itemIdFromLink . $this->sierra->getCheckDigit($itemIdFromLink));
	}
}
