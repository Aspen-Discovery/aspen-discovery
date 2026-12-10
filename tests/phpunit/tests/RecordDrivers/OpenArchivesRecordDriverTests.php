<?php
namespace RecordDrivers;

use OpenArchivesRecordDriver;
use PHPUnit\Framework\Attributes\DataProvider;
use PHPUnit\Framework\TestCase;

class OpenArchivesRecordDriverTests extends TestCase {
	public function __construct(string $name) {
		parent::__construct($name);
		require_once __DIR__ . '/../../../../code/web/RecordDrivers/OpenArchivesRecordDriver.php';
	}

	public static function aspenRecordIdProvider(): array {
		return [
			['omeka:7096', '/Omeka/7096/Home'],
			['omeka:1', '/Omeka/1/Home'],
			[null, null],
			['', null],
			['7096', null],
			['unknown:7096', null],
			['omeka:', null],
			['Omeka:1', null],
			['omeka:1:2', null],
			['omeka:abc', null],
		];
	}

	#[DataProvider('aspenRecordIdProvider')]
	public function testGetAspenRecordUrl(?string $aspenRecordId, ?string $expectedUrl): void {
		$this->assertEquals($expectedUrl, OpenArchivesRecordDriver::getAspenRecordUrl($aspenRecordId));
	}
}
