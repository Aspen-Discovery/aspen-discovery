<?php
/** @noinspection SqlDialectInspection */

/** @noinspection PhpUnused */
function getUpdates26_11_00(): array {
	$now = time();

	return [
		/*'name' => [
			 'title' => '',
			 'description' => '',
			 'continueOnError' => false,
			 'sql' => [
				 ''
			 ]
		 ], //name*/

		//mark n

		//kirstien

		//kodi
		'web_resource_filter_settings' => [
			'title' => 'Web Resource Page Filters',
			'description' => 'Add column for storing if a web resource page has filter options.',
			'continueOnError' => false,
			'sql' => [
				"ALTER TABLE web_builder_web_resources_settings ADD COLUMN showFilterOptionsListing TINYINT(1) NOT NULL DEFAULT 0",
				"ALTER TABLE web_builder_web_resources_settings ADD COLUMN showFilterOptionsAtoZ TINYINT(1) NOT NULL DEFAULT 0",
			],
		], //web_resource_filter_settings
		//yanjun
		'paypal_client_credentials_length' => [
			'title' => 'Expand PayPal Client Credential Lengths',
			'description' => 'Increase the maximum length of PayPal Client ID and Client Secret to 100 characters.',
			'continueOnError' => false,
			'sql' => [
				'ALTER TABLE paypal_settings MODIFY COLUMN clientId VARCHAR(100) DEFAULT NULL',
				'ALTER TABLE paypal_settings MODIFY COLUMN clientSecret VARCHAR(100) DEFAULT NULL',
			]
		], //paypal_client_credentials_length

		//imani

		//galen

		//chloe

		//pedro

		//mark j

		//lucas

		//tomas

		// stephen

		//jacob - OpenFifth


	];
}
