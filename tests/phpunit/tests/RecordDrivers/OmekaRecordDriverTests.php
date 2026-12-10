<?php
namespace RecordDrivers;

use OmekaRecordDriver;
use PHPUnit\Framework\Attributes\DataProvider;
use PHPUnit\Framework\TestCase;

class OmekaRecordDriverTests extends TestCase {
	public function __construct(string $name) {
		parent::__construct($name);
		require_once __DIR__ . '/../../../../code/web/RecordDrivers/OmekaRecordDriver.php';
	}

	public static function mediaTypeProvider(): array {
		return [
			[null, 'Web Content'],
			['', 'Web Content'],
			['image/jpeg', 'Photo'],
			['image/tiff', 'Photo'],
			['application/pdf', 'PDF'],
			['audio/mpeg', 'eAudio'],
			['video/mp4', 'eVideo'],
			['text/html', 'Web Content'],
			['application/zip', 'Web Content'],
		];
	}

	#[DataProvider('mediaTypeProvider')]
	public function testGetFormatForMediaType(?string $mediaType, string $expectedFormat): void {
		$this->assertEquals($expectedFormat, OmekaRecordDriver::getFormatForMediaType($mediaType));
	}

	public static function languageValueProvider(): array {
		return [
			['eng', 'eng'],
			['en', 'eng'],
			['fr', 'fre'],
			['English', 'eng'],
			['Welsh', 'wel'],
			['Klingon', 'tlh'],
			['Not A Language', 'unk'],
		];
	}

	#[DataProvider('languageValueProvider')]
	public function testGetThreeLetterLanguageCode(string $languageValue, string $expectedCode): void {
		$this->assertEquals($expectedCode, OmekaRecordDriver::getThreeLetterLanguageCode($languageValue));
	}

	public static function publicationDetailProvider(): array {
		return [
			['Colored Conventions Project', '1968', 'Colored Conventions Project, 1968'],
			[null, '1968', '1968'],
			['Colored Conventions Project', null, 'Colored Conventions Project'],
			['Smith & Sons', '1968', 'Smith &amp; Sons, 1968'],
			[null, null, ''],
		];
	}

	#[DataProvider('publicationDetailProvider')]
	public function testFormatPublicationDetail(?string $publisher, ?string $date, string $expected): void {
		$this->assertEquals($expected, OmekaRecordDriver::formatPublicationDetail($publisher, $date));
	}

	public function testDescribeClassicMediaFile(): void {
		$media = json_decode('{"id": 6957, "order": 1, "mime_type": "image/jpeg", "file_urls": {"original": "https://example.org/files/original/a.jpg", "fullsize": "https://example.org/files/fullsize/a.jpg", "square_thumbnail": "https://example.org/files/square_thumbnails/a.jpg"}, "element_texts": [{"element_set": {"name": "Dublin Core"}, "element": {"name": "Title"}, "text": "Zaenger family portrait"}, {"element_set": {"name": "Dublin Core"}, "element": {"name": "Description"}, "text": "Studio photograph"}]}');
		$mediaFile = OmekaRecordDriver::describeMediaFile($media);
		$this->assertEquals('https://example.org/files/original/a.jpg', $mediaFile['url']);
		$this->assertEquals('https://example.org/files/square_thumbnails/a.jpg', $mediaFile['thumbnailUrl']);
		$this->assertEquals('Zaenger family portrait', $mediaFile['title']);
		$this->assertEquals('Studio photograph', $mediaFile['description']);
		$this->assertEquals('Photo', $mediaFile['format']);
	}

	public function testDescribeOmekaSMediaFile(): void {
		$media = json_decode('{"o:id": 12, "o:media_type": "application/pdf", "o:original_url": "https://example.org/files/original/b.pdf", "o:thumbnail_urls": {"medium": "https://example.org/files/medium/b.jpg", "square": "https://example.org/files/square/b.jpg"}, "dcterms:title": [{"@value": "Minutes, page 2"}]}');
		$mediaFile = OmekaRecordDriver::describeMediaFile($media);
		$this->assertEquals('https://example.org/files/original/b.pdf', $mediaFile['url']);
		$this->assertEquals('https://example.org/files/square/b.jpg', $mediaFile['thumbnailUrl']);
		$this->assertEquals('Minutes, page 2', $mediaFile['title']);
		$this->assertEquals('', $mediaFile['description']);
		$this->assertEquals('PDF', $mediaFile['format']);
	}

	public function testDescribeMediaFileWithoutUrls(): void {
		$media = json_decode('{"id": 1, "mime_type": "image/jpeg", "element_texts": []}');
		$this->assertNull(OmekaRecordDriver::describeMediaFile($media));
	}

	public static function mediaUrlProvider(): array {
		return [
			'Omeka S original that is not a web URL' => ['{"o:id": 13, "o:original_url": "javascript:alert(1)", "o:thumbnail_urls": {"square": "https://example.org/sq.jpg"}}', 'https://example.org/sq.jpg', 'https://example.org/sq.jpg'],
			'Omeka S thumbnail that is not a web URL' => ['{"o:id": 14, "o:original_url": "https://example.org/a.pdf", "o:thumbnail_urls": {"square": "data:text/html,x"}}', 'https://example.org/a.pdf', null],
			'Omeka S medium thumbnail when square is not a web URL' => ['{"o:id": 15, "o:original_url": "https://example.org/a.pdf", "o:thumbnail_urls": {"square": "javascript:x", "medium": "https://example.org/m.jpg"}}', 'https://example.org/a.pdf', 'https://example.org/m.jpg'],
			'Omeka S URL that is not a string' => ['{"o:id": 16, "o:original_url": ["https://example.org/a.pdf"], "o:thumbnail_urls": {"square": "https://example.org/sq.jpg"}}', 'https://example.org/sq.jpg', 'https://example.org/sq.jpg'],
			'upper case scheme' => ['{"o:id": 17, "o:original_url": "HTTPS://example.org/a.pdf"}', 'HTTPS://example.org/a.pdf', null],
			'Classic original that is not a web URL uses fullsize' => ['{"id": 18, "file_urls": {"original": "ftp://example.org/a.tif", "fullsize": "https://example.org/full.jpg", "thumbnail": "https://example.org/t.jpg"}}', 'https://example.org/full.jpg', 'https://example.org/t.jpg'],
			'Classic thumbnail when square is not a web URL' => ['{"id": 19, "file_urls": {"original": "https://example.org/a.jpg", "square_thumbnail": "javascript:x", "thumbnail": "https://example.org/t.jpg"}}', 'https://example.org/a.jpg', 'https://example.org/t.jpg'],
		];
	}

	#[DataProvider('mediaUrlProvider')]
	public function testDescribeMediaFileKeepsWebUrlsOnly(string $mediaJson, string $expectedUrl, ?string $expectedThumbnailUrl): void {
		$mediaFile = OmekaRecordDriver::describeMediaFile(json_decode($mediaJson));
		$this->assertEquals($expectedUrl, $mediaFile['url']);
		$this->assertEquals($expectedThumbnailUrl, $mediaFile['thumbnailUrl']);
	}

	public static function mediaWithoutWebUrlProvider(): array {
		return [
			'Omeka S with script and data URLs' => ['{"o:id": 20, "o:original_url": "javascript:alert(1)", "o:thumbnail_urls": {"square": "data:text/html,x"}}'],
			'URL with leading space' => ['{"o:id": 21, "o:original_url": " https://example.org/a.pdf"}'],
			'scheme relative URL' => ['{"o:id": 22, "o:original_url": "//example.org/a.pdf"}'],
			'Classic with a script URL' => ['{"id": 23, "file_urls": {"original": "javascript:alert(1)"}}'],
		];
	}

	#[DataProvider('mediaWithoutWebUrlProvider')]
	public function testDescribeMediaFileWithoutWebUrls(string $mediaJson): void {
		$this->assertNull(OmekaRecordDriver::describeMediaFile(json_decode($mediaJson)));
	}

	public function testDescribeMediaFileIgnoresOtherElementSets(): void {
		$media = json_decode('{"id": 24, "file_urls": {"fullsize": "https://example.org/full.jpg", "thumbnail": "https://example.org/t.jpg"}, "element_texts": [{"element_set": {"name": "Item Type Metadata"}, "element": {"name": "Title"}, "text": "Not the title"}]}');
		$mediaFile = OmekaRecordDriver::describeMediaFile($media);
		$this->assertEquals('https://example.org/full.jpg', $mediaFile['url']);
		$this->assertEquals('https://example.org/t.jpg', $mediaFile['thumbnailUrl']);
		$this->assertEquals('', $mediaFile['title']);
	}

	public static function htmlValueProvider(): array {
		return [
			[['Plain text'], ['Plain text']],
			[["<ul>\n<li>Howell Area Archives</li>\n<li><span>Duane Zemper</span></li>\n</ul>"], ['Howell Area Archives', 'Duane Zemper']],
			[['Line one<br>Line two<br/>Line three'], ['Line one', 'Line two', 'Line three']],
			[['<p>Deed &amp; map</p>', ' Second  value '], ['Deed & map', 'Second value']],
			[['<p></p>', ''], []],
			[['Smith &lt;script&gt;alert(1)&lt;/script&gt;'], ['Smith alert(1)']],
			[['H<sub>2</sub>O'], ['H2O']],
			[['1 &amp; 2'], ['1 & 2']],
		];
	}

	#[DataProvider('htmlValueProvider')]
	public function testSplitHtmlValues(array $values, array $expected): void {
		$this->assertEquals($expected, OmekaRecordDriver::splitHtmlValues($values));
	}
}
