<?php
/** @noinspection SqlDialectInspection */

/** @noinspection PhpUnused */
function getUpdates27_05_00(): array {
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
		'oauth2_rate_limits_per_client' => [
			'title' => 'OAuth2 rate limits per client',
			'description' => 'Count OAuth2 API requests per client and endpoint',
			'continueOnError' => false,
			'sql' => [
				// The stored counters belong to placeholder client ids and expire within the hour anyway
				'TRUNCATE TABLE oauth2_rate_limits',
				'ALTER TABLE oauth2_rate_limits DROP INDEX unique_rate_limit, ADD UNIQUE KEY unique_rate_limit (client_id, endpoint)',
			],
		], //oauth2_rate_limits_per_client

		'oauth2_client_rate_limits' => [
			'title' => 'OAuth2 client rate limits',
			'description' => 'Allow a rate limit per OAuth2 client',
			'continueOnError' => false,
			'sql' => [
				'ALTER TABLE oauth2_clients ADD COLUMN rate_limit_requests INT NOT NULL DEFAULT 0 AFTER is_active',
				'ALTER TABLE oauth2_clients ADD COLUMN rate_limit_window INT NOT NULL DEFAULT 0 AFTER rate_limit_requests',
			],
		], //oauth2_client_rate_limits

		//tomas

		// stephen

		//jacob - OpenFifth


	];
}
