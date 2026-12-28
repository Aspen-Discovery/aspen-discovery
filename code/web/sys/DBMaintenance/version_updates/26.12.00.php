<?php
/** @noinspection SqlDialectInspection */

/** @noinspection PhpUnused */
function getUpdates26_12_00(): array {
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

		//yanjun

		//imani

		//galen

		//chloe

		//pedro

		//mark j

		//lucas

		//tomas

		// stephen

		//jacob - OpenFifth

		//nick - ByWater
		'account_profile_exact_location_matching' => [
			'title' => 'Account Profile - Exact pickup location matching (Sierra only)',
			'description' => 'When using the ILS to determine valid pickup locations use exact matching against locations defined in Aspen.',
			'sql' => [
				'ALTER TABLE account_profiles ADD COLUMN exactLocationMatching TINYINT(1) NOT NULL DEFAULT 0',
			],
		], //account_profile_exact_location_matching

	];
}
