<?php

use PHPUnit\Framework\TestCase;
use PHPUnit\Framework\Attributes\DataProvider;

class InterfaceTests extends TestCase {
	private string $fixtureDir;
	private string $compileDir;

	protected function setUp(): void {
		$this->fixtureDir = sys_get_temp_dir() . '/aspen_tpl_fixtures_' . uniqid();
		$this->compileDir = $this->fixtureDir . '/compiled';
		mkdir($this->compileDir, 0755, true);
		file_put_contents("$this->fixtureDir/parent.tpl", '<p>parent</p>{include file="child.tpl"}');
		file_put_contents("$this->fixtureDir/child.tpl", '<span>child</span>');
		file_put_contents("$this->fixtureDir/dynamic.tpl", '{include file=$childTemplate}');
	}

	protected function tearDown(): void {
		IPAddress::$_showDebuggingInformation = null;
		unset($_REQUEST['showTemplatePaths']);
		exec('rm -rf ' . escapeshellarg($this->fixtureDir));
	}

	private function createInterface(bool $debug, bool $requestParam): UInterface {
		IPAddress::$_showDebuggingInformation = $debug;
		if ($requestParam) {
			$_REQUEST['showTemplatePaths'] = 1;
		} else {
			unset($_REQUEST['showTemplatePaths']);
		}
		$interface = new UInterface();
		$interface->setTemplateDir($this->fixtureDir);
		$interface->setCompileDir($this->compileDir);
		return $interface;
	}

	public function testFeatureOffWithoutDebugging(): void {
		$interface = $this->createInterface(false, true);
		$this->assertEmpty($interface->compile_id);
		$this->assertStringNotContainsString('<!-- BEGIN', $interface->fetch('parent.tpl'));
	}

	public function testIncludesAreWrapped(): void {
		$output = $this->createInterface(true, true)->fetch('parent.tpl');
		$this->assertStringContainsString("<!-- BEGIN $this->fixtureDir/parent.tpl -->", $output);
		$this->assertStringContainsString("<!-- BEGIN $this->fixtureDir/child.tpl -->", $output);
		$this->assertSame(substr_count($output, '<!-- BEGIN'), substr_count($output, '<!-- END'));
	}

	public function testDynamicIncludeIsWrapped(): void {
		$interface = $this->createInterface(true, true);
		$interface->assign('childTemplate', 'child.tpl');
		$this->assertStringContainsString('child.tpl -->', $interface->fetch('dynamic.tpl'));
	}

	public function testDebugCompiledFilesNotServedToRegularVisitors(): void {
		$this->createInterface(true, true)->fetch('parent.tpl');
		$output = $this->createInterface(false, false)->fetch('parent.tpl');
		$this->assertStringNotContainsString('<!-- BEGIN', $output);
	}

	#[DataProvider('skippedPathProvider')]
	public function testNonHtmlTemplatesSkipped(string $relativePath): void {
		$path = "$this->fixtureDir/$relativePath";
		@mkdir(dirname($path), 0755, true);
		file_put_contents($path, 'plain');
		$this->assertSame('plain', $this->createInterface(true, true)->fetch("file:$path"));
	}

	public static function skippedPathProvider(): array {
		return [['Emails/notice.tpl'], ['API/result.tpl'], ['body.txt.tpl'], ['data.json.tpl'], ['feed.xml.tpl'], ['script.js.tpl']];
	}
}