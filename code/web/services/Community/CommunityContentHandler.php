<?php

namespace AspenDiscovery\services\Community;

use SystemVariables;
use CurlWrapper;

class CommunityContentHandler {

    public function __construct() {
        // This class is the building block for a DAL for accessing data associated with CommunityContent
    }

    public function searchCommunitySharedContent(string $objectType, string $searchTerm = '') : ?object {
		$systemVariables = SystemVariables::getSystemVariables();
		if (!$systemVariables || empty($systemVariables->communityContentUrl)) {
			return null;
		}

		$curl = new CurlWrapper();
		$url = $systemVariables->communityContentUrl . '/API/CommunityAPI?' . http_build_query([
			'method' => 'searchSharedContent',
			'objectType' => $objectType,
			'communitySearchTerm' => $searchTerm,
		]);
        $unpackObject = fn($obj) => ($obj && is_object($obj)) ? $obj->result : $obj;
		$searchResults = $unpackObject(json_decode($curl->curlGetPage($url)));
        return $searchResults;
	}
}