<?php /** @noinspection PhpMissingFieldTypeInspection */
require_once ROOT_DIR . '/sys/Omeka/OmekaScope.php';

abstract class OmekaScopeLink extends DataObject {
	public $__displayNameColumn = 'scope_name';
	public $id;
	public $omekaScopeId;
	protected $_scopeName;

	abstract protected function getOwnerId();

	public function __get($name) {
		if ($name != 'scope_name') {
			return parent::__get($name);
		}
		if ($this->_scopeName !== null) {
			return $this->_scopeName;
		}
		$this->_scopeName = (string)$this->omekaScopeId;
		$usesParentLibraryScopes = $this->omekaScopeId == -1;
		if ($usesParentLibraryScopes) {
			$this->_scopeName = 'All Omeka Content for parent library';
			return $this->_scopeName;
		}
		if (empty($this->omekaScopeId)) {
			return $this->_scopeName;
		}
		$scope = new OmekaScope();
		$scope->id = $this->omekaScopeId;
		if ($scope->find(true)) {
			$this->_scopeName = $scope->name;
		}
		return $this->_scopeName;
	}

	/** @noinspection PhpUnusedParameterInspection */
	public function getEditLink(string $context): string {
		return '/Omeka/Scopes?objectAction=edit&id=' . $this->omekaScopeId;
	}

	public function insert(string $context = '') : int|bool {
		$ret = parent::insert();
		if ($ret === FALSE) {
			return $ret;
		}
		OmekaScope::markSettingsForFullUpdate($this->omekaScopeId);
		return $ret;
	}

	public function update(string $context = '') : int|bool {
		$storedLink = $this->getStoredLink();
		$ret = parent::update();
		$hasNothingToCompare = $ret === FALSE || $storedLink == null;
		if ($hasNothingToCompare) {
			return $ret;
		}
		$scopeChanged = $storedLink->omekaScopeId != $this->omekaScopeId;
		$ownerChanged = $this->getOwnerId() !== null && $storedLink->getOwnerId() != $this->getOwnerId();
		$linkChanged = $scopeChanged || $ownerChanged;
		if (!$linkChanged) {
			return $ret;
		}
		OmekaScope::markSettingsForFullUpdate($this->omekaScopeId);
		if ($scopeChanged) {
			OmekaScope::markSettingsForFullUpdate($storedLink->omekaScopeId);
		}
		return $ret;
	}

	public function delete(bool $useWhere = false, bool $hardDelete = false) : bool|int {
		$ret = parent::delete($useWhere, $hardDelete);
		if ($ret === FALSE) {
			return $ret;
		}
		OmekaScope::markSettingsForFullUpdate($this->omekaScopeId);
		return $ret;
	}

	private function getStoredLink() : ?OmekaScopeLink {
		if (empty($this->id)) {
			return null;
		}
		$linkClass = get_class($this);
		$storedLink = new $linkClass();
		$storedLink->id = $this->id;
		if (!$storedLink->find(true)) {
			return null;
		}
		return $storedLink;
	}
}
