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
		'rename_templateContent_to_pageContent_on_grapes_web_builder' => [
			'title' => 'Rename templateContent To pageContent On GrapesJS Pages',
			'description' => 'Rename templateContent To pageContent On grapes_web_builder',
			'continueOnError' => true,
			'sql' => [
				"ALTER TABLE grapes_web_builder CHANGE COLUMN IF EXISTS templateContent pageContent LONGTEXT DEFAULT NULL"
			]
		], //rename_templateContent_to_pageContent_on_grapes_web_builder

		//pedro

		//mark j

		//lucas

		//tomas

		// stephen

		//jacob - OpenFifth


	];
}
