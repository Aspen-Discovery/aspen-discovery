<?php

namespace services\API;

use Action;
use GreenhouseAPI;
use GreenhouseSettings;
use PHPUnit\Framework\TestCase;
use SystemVariables;

class GreenhouseAPITests extends TestCase {
	private const KEY_A = 'unitTestKeyA';
	private const KEY_B = 'unitTestKeyB';

	private ?GreenhouseSettings $greenhouseSettings = null;
	private ?string $originalGreenhouseUrl = null;

	protected function setUp(): void {
		require_once __DIR__ . '/../../../../../code/web/services/API/GreenhouseAPI.php';
		require_once __DIR__ . '/../../../../../code/web/sys/Greenhouse/GreenhouseSettings.php';
		require_once __DIR__ . '/../../../../../code/web/sys/SystemVariables.php';

		$this->greenhouseSettings = new GreenhouseSettings();
		$this->greenhouseSettings->apiKey1 = self::KEY_A;
		$this->greenhouseSettings->apiKey2 = self::KEY_B;
		$this->greenhouseSettings->insert();

		//Force grantTokenAccess to use the internal fallback
		$systemVariables = SystemVariables::getSystemVariables();
		$this->originalGreenhouseUrl = $systemVariables->greenhouseUrl;
		$systemVariables->greenhouseUrl = '';

		$_POST = [];
		unset($_SERVER['PHP_AUTH_USER'], $_SERVER['PHP_AUTH_PW']);
	}

	protected function tearDown(): void {
		if ($this->greenhouseSettings != null) {
			$this->greenhouseSettings->delete();
		}
		SystemVariables::getSystemVariables()->greenhouseUrl = $this->originalGreenhouseUrl;

		$_POST = [];
		unset($_SERVER['PHP_AUTH_USER'], $_SERVER['PHP_AUTH_PW']);
	}

	public function test_authenticateTokens_ValidKeysAsArguments() {
		$greenhouseAPI = new GreenhouseAPI('internal');
		$response = $greenhouseAPI->authenticateTokens(self::KEY_A, self::KEY_B);
		$this->assertTrue($response['success']);
	}

	public function test_authenticateTokens_InvalidKeyAsArgument() {
		$greenhouseAPI = new GreenhouseAPI('internal');
		$response = $greenhouseAPI->authenticateTokens(self::KEY_A, 'notAValidKey');
		$this->assertFalse($response['success']);
	}

	public function test_authenticateTokens_NoGreenhouseSettings() {
		$this->greenhouseSettings->delete();
		$this->greenhouseSettings = null;

		$greenhouseAPI = new GreenhouseAPI('internal');
		$response = $greenhouseAPI->authenticateTokens(self::KEY_A, self::KEY_B);
		$this->assertFalse($response['success']);
	}

	public function test_authenticateTokens_ValidKeysFromPost() {
		$_POST['key1'] = self::KEY_A;
		$_POST['key2'] = self::KEY_B;

		$greenhouseAPI = new GreenhouseAPI('internal');
		$response = $greenhouseAPI->authenticateTokens();
		$this->assertTrue($response['success']);
	}

	public function test_authenticateTokens_MissingPostKey() {
		$_POST['key1'] = self::KEY_A;

		$greenhouseAPI = new GreenhouseAPI('internal');
		$response = $greenhouseAPI->authenticateTokens();
		$this->assertFalse($response['success']);
	}

	public function test_authenticateTokens_ArgumentsOverridePost() {
		$_POST['key1'] = 'notAValidKey';
		$_POST['key2'] = 'notAValidKey';

		$greenhouseAPI = new GreenhouseAPI('internal');
		$response = $greenhouseAPI->authenticateTokens(self::KEY_A, self::KEY_B);
		$this->assertTrue($response['success']);
	}

	public function test_grantTokenAccess_InternalFallbackValidKeys() {
		$_SERVER['PHP_AUTH_USER'] = base64_encode(self::KEY_A);
		$_SERVER['PHP_AUTH_PW'] = base64_encode(self::KEY_B);

		$this->assertTrue($this->getTokenAction()->callGrantTokenAccess());
	}

	public function test_grantTokenAccess_InternalFallbackInvalidKeys() {
		$_SERVER['PHP_AUTH_USER'] = base64_encode(self::KEY_A);
		$_SERVER['PHP_AUTH_PW'] = base64_encode('notAValidKey');

		$this->assertFalse($this->getTokenAction()->callGrantTokenAccess());
	}

	private function getTokenAction(): Action {
		return new class extends Action {
			function launch() {}

			function getBreadcrumbs(): array {
				return [];
			}

			public function callGrantTokenAccess(): bool {
				return $this->grantTokenAccess();
			}
		};
	}
}
