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

		//tomas

		// stephen

		//jacob - OpenFifth

		//sam - ByWater Solutions
		'novelist_data_unique_grouped_work' => [
			'title' => 'Unique NoveList Data per Grouped Work',
			'description' => 'Remove duplicate NoveList data rows for a grouped work, keeping the most recently updated one, and only allow one row per grouped work',
			'continueOnError' => false,
			'sql' => [
				"DELETE older FROM novelist_data older INNER JOIN novelist_data newer ON older.groupedRecordPermanentId = newer.groupedRecordPermanentId AND (COALESCE(older.lastUpdate, 0) < COALESCE(newer.lastUpdate, 0) OR (COALESCE(older.lastUpdate, 0) = COALESCE(newer.lastUpdate, 0) AND older.id < newer.id))",
				"ALTER TABLE novelist_data DROP INDEX groupedRecordPermanentId, ADD UNIQUE INDEX groupedRecordPermanentId (groupedRecordPermanentId)",
			],
		], //novelist_data_unique_grouped_work


	];
}
