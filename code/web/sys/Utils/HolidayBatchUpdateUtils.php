<?php

/**
 * Helpers for Batch Update Holidays, which loads a Sierra Days Closed table into Aspen holidays.
 */
class HolidayBatchUpdateUtils {
	/**
	 * Returns the ids of the codes that match a code from a Sierra Days Closed table.
	 * Codes match exactly unless they use wildcards: ? matches any one character (including the blank padding
	 * Sierra uses for codes shorter than 5 characters) and * matches any characters. ????? matches everything.
	 */
	public static function getCodeMatches(string $sierraCode, array $codes): array {
		if ($sierraCode == '?????') {
			return array_keys($codes);
		}
		$pattern = '/^' . strtr(preg_quote(strtolower($sierraCode), '/'), [
			'\\?' => '.',
			'\\*' => '.*',
		]) . ' *$/';
		$matches = [];
		foreach ($codes as $id => $code) {
			if ($code === null || $code === '') {
				continue;
			}
			if (preg_match($pattern, str_pad(strtolower($code), 5))) {
				$matches[] = $id;
			}
		}
		return $matches;
	}

	/**
	 * Converts a date from the batch upload to Y-m-d. Accepts MM/DD (using $defaultYear), MM/DD/YY, MM/DD/YYYY
	 * and YYYY-MM-DD. Returns null if the date is not valid.
	 */
	public static function parseHolidayDate(string $holidayDate, int $defaultYear): ?string {
		if (preg_match('/^(\d{4})-(\d{1,2})-(\d{1,2})$/', $holidayDate, $matches)) {
			$year = (int)$matches[1];
			$month = (int)$matches[2];
			$day = (int)$matches[3];
		} elseif (preg_match('#^(\d{1,2})[/-](\d{1,2})(?:[/-](\d{2}|\d{4}))?$#', $holidayDate, $matches)) {
			$month = (int)$matches[1];
			$day = (int)$matches[2];
			if (empty($matches[3])) {
				$year = $defaultYear;
			} elseif (strlen($matches[3]) == 2) {
				$year = 2000 + (int)$matches[3];
			} else {
				$year = (int)$matches[3];
			}
		} else {
			return null;
		}
		if (!checkdate($month, $day, $year)) {
			return null;
		}
		return sprintf('%04d-%02d-%02d', $year, $month, $day);
	}

	public static function parseSierraHolidayData($holidayInformation): array {
		//parse text into an array of rows that are an array of columns
		$rows = [];

		// Split into lines
		$lines = preg_split('/\r?\n/', trim($holidayInformation));

		foreach ($lines as $line) {
			//replace commas with spaces since we split info up based on whitespace between values later
			$line = trim(str_replace(',', ' ', $line));

			// Skip blank lines
			if ($line === '') {
				continue;
			}

			// Primary split: one or more tabs OR two or more consecutive spaces
			$cols = preg_split('/\t+|\s{2,}/', $line, -1, PREG_SPLIT_NO_EMPTY);

			// Fallback: if only 1 column found, try splitting on any whitespace
			if (count($cols) < 2) {
				$cols = preg_split('/\s+/', $line, 3, PREG_SPLIT_NO_EMPTY);
			}

			$count = count($cols);

			if ($count >= 3) {
				// 3+ columns: skip the first (number prefix), keep the next two
				$rows[] = array_map('trim', array_slice($cols, 1, 2));
			} elseif ($count === 2) {
				// 2 columns: no number prefix, use both as-is
				$rows[] = array_map('trim', $cols);
			} //else we ignore current line since we need a library/location code & date
		}

		return $rows;
	}

	public static function getDatesForDayOfWeek(string $dayName, int $year): array {
		$map = [
			'mon' => 'Monday',
			'tue' => 'Tuesday',
			'wed' => 'Wednesday',
			'thu' => 'Thursday',
			'fri' => 'Friday',
			'sat' => 'Saturday',
			'sun' => 'Sunday',
		];

		$dayName = $map[strtolower(substr($dayName, 0, 3))] ?? $dayName;

		$startDate = new DateTime("first $dayName of January $year");
		$endDate   = new DateTime("$year-12-31");
		$interval  = new DateInterval('P7D');
		$dates     = [];

		while ($startDate <= $endDate) {
			$dates[] = $startDate->format('Y-m-d');
			$startDate->add($interval);
		}

		return $dates;
	}
}
