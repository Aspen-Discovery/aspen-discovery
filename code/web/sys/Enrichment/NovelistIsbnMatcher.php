<?php
require_once ROOT_DIR . '/Drivers/marmot_inc/ISBNConverter.php';

/**
 * Compares the ISBNs NoveList returns for a title with the ISBNs of grouped works in the catalog,
 * so cached NoveList data is only linked to a work that really holds one of the title's ISBNs.
 */
class NovelistIsbnMatcher {
	/**
	 * Normalize an ISBN to ISBN-13 so ISBN-10 and ISBN-13 forms of the same book compare equal.
	 *
	 * @param string|null $isbn
	 * @return string The ISBN-13, or an empty string if the value is not a 10 or 13 digit ISBN.
	 */
	public static function normalizeIsbn(?string $isbn): string {
		if ($isbn === null) {
			return '';
		}
		$isbn = strtoupper(preg_replace('/[^0-9Xx]/', '', $isbn));
		if (strlen($isbn) == 10) {
			return ISBNConverter::convertISBN10to13($isbn);
		} elseif (strlen($isbn) == 13 && ctype_digit($isbn)) {
			return $isbn;
		}
		return '';
	}

	/**
	 * @param array $isbns
	 * @return string[] The unique ISBN-13s, keyed by ISBN-13.
	 */
	public static function normalizeIsbns(array $isbns): array {
		$normalizedIsbns = [];
		foreach ($isbns as $isbn) {
			$normalizedIsbn = self::normalizeIsbn((string)$isbn);
			if ($normalizedIsbn !== '') {
				$normalizedIsbns[$normalizedIsbn] = $normalizedIsbn;
			}
		}
		return $normalizedIsbns;
	}

	/**
	 * @param array $isbns1
	 * @param array $isbns2
	 * @return bool True if the two lists have at least one ISBN in common.
	 */
	public static function sharesIsbn(array $isbns1, array $isbns2): bool {
		return count(array_intersect_key(self::normalizeIsbns($isbns1), self::normalizeIsbns($isbns2))) > 0;
	}

	/**
	 * Pick the first candidate work that shares an ISBN with the NoveList title.
	 *
	 * Candidates are read one at a time and the search stops at the first match, so a generator can load works lazily.
	 *
	 * @param iterable $candidateIsbns The ISBNs of each candidate work, keyed by grouped work id, in order of preference.
	 * @param array $novelistIsbns The ISBNs NoveList returned for the title.
	 * @return string|null The grouped work id, or null if no candidate shares an ISBN.
	 *                     When NoveList gave no ISBNs nothing can be checked, so the first candidate is used.
	 */
	public static function chooseMatchingWork(iterable $candidateIsbns, array $novelistIsbns): ?string {
		$noveListHasIsbns = !empty(self::normalizeIsbns($novelistIsbns));
		foreach ($candidateIsbns as $groupedWorkId => $isbns) {
			if (!$noveListHasIsbns || self::sharesIsbn($isbns, $novelistIsbns)) {
				return (string)$groupedWorkId;
			}
		}
		return null;
	}
}
