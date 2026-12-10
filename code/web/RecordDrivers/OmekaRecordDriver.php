<?php

require_once ROOT_DIR . '/RecordDrivers/RecordInterface.php';
require_once ROOT_DIR . '/sys/Omeka/OmekaTitle.php';
require_once ROOT_DIR . '/sys/Omeka/OmekaSetting.php';

class OmekaRecordDriver extends RecordInterface {
	private string $id;
	private ?OmekaTitle $omekaTitle;
	private ?stdClass $omekaRawMetadata = null;
	private ?OmekaSetting $omekaSetting = null;
	private bool $valid;

	public function __construct($recordData) {
		$this->id = (string)$recordData;

		$this->omekaTitle = new OmekaTitle();
		$this->omekaTitle->id = $recordData;
		$titleExists = is_numeric($recordData) && $this->omekaTitle->find(true);
		$this->valid = $titleExists && !$this->omekaTitle->deleted;
		if (!$this->valid) {
			$this->omekaTitle = null;
			return;
		}
		$rawMetadata = json_decode($this->omekaTitle->rawResponse);
		if (!is_object($rawMetadata)) {
			return;
		}
		$this->omekaRawMetadata = $rawMetadata;
	}

	function isValid(): bool {
		return $this->valid;
	}

	public function getModule(): string {
		return 'Omeka';
	}

	public function getRecordType(): string {
		return 'omeka';
	}

	public function getUniqueID(): string {
		return $this->id;
	}

	public function getPermanentId(): string {
		return $this->id;
	}

	private function getSetting(): ?OmekaSetting {
		if ($this->omekaSetting != null) {
			return $this->omekaSetting;
		}
		$setting = new OmekaSetting();
		$setting->id = $this->omekaTitle->settingId;
		if (!$setting->find(true)) {
			return null;
		}
		$this->omekaSetting = $setting;
		return $this->omekaSetting;
	}

	public function getPublicUrl(): ?string {
		$setting = $this->getSetting();
		if ($setting == null) {
			return null;
		}
		$baseUrl = rtrim($setting->baseUrl, '/');
		if ($setting->apiVersion == 'classic') {
			return $baseUrl . '/items/show/' . $this->omekaTitle->omekaId;
		}
		if (empty($setting->siteSlug)) {
			return null;
		}
		return $baseUrl . '/s/' . $setting->siteSlug . '/item/' . $this->omekaTitle->omekaId;
	}

	private static function isClassicResource(object $resource): bool {
		return !isset($resource->{'o:id'});
	}

	private function getFirstLiteralValue(string $property): ?string {
		$values = $this->getAllLiteralValues($property);
		return $values[0] ?? null;
	}

	private function getAllLiteralValues(string $property): array {
		if ($this->omekaRawMetadata == null) {
			return [];
		}
		return self::getAllLiteralValuesFrom($this->omekaRawMetadata, $property);
	}

	private static function getAllLiteralValuesFrom(object $resource, string $property): array {
		if (self::isClassicResource($resource)) {
			return self::splitHtmlValues(self::getClassicElementTexts($resource, $property));
		}
		$literalValues = [];
		$values = $resource->{$property} ?? null;
		$hasNoValues = empty($values) || !is_array($values);
		if ($hasNoValues) {
			return $literalValues;
		}
		foreach ($values as $value) {
			if (empty($value->{'@value'})) {
				continue;
			}
			$literalValues[] = $value->{'@value'};
		}
		return self::splitHtmlValues($literalValues);
	}

	public static function splitHtmlValues(array $values): array {
		$texts = [];
		foreach ($values as $value) {
			foreach (preg_split('~</(?:li|p|div|tr|h[1-6])>|<br\s*/?>~i', $value) as $piece) {
				$text = trim(preg_replace('/\s+/', ' ', strip_tags(html_entity_decode(strip_tags($piece)))));
				if ($text === '') {
					continue;
				}
				$texts[] = $text;
			}
		}
		return $texts;
	}

	private static function getClassicElementTexts(object $resource, string $property): array {
		$elementName = ucfirst(substr($property, strpos($property, ':') + 1));
		$elementTexts = $resource->element_texts ?? null;
		$hasNoElementTexts = empty($elementTexts) || !is_array($elementTexts);
		if ($hasNoElementTexts) {
			return [];
		}
		$texts = [];
		foreach ($elementTexts as $elementText) {
			$isDublinCore = ($elementText->element_set->name ?? '') == 'Dublin Core';
			$matchesElement = strcasecmp($elementText->element->name ?? '', $elementName) == 0;
			$isWantedText = $isDublinCore && $matchesElement && !empty($elementText->text);
			if (!$isWantedText) {
				continue;
			}
			$texts[] = $elementText->text;
		}
		return $texts;
	}
}
