<?php

require_once ROOT_DIR . '/sys/User/Booking.php';

class BookingService {

	public static function storeBooking(User $patron, string $itemId, string $recordId, string $startDate, string $endDate, ?string $pickupBranch, array $apiResponse): void {
		$booking = new Booking();
		$booking->userId                = $patron->id;
		$booking->recordId              = self::getBareRecordId($recordId);
		$booking->itemId                = $itemId;
		$booking->ils_booking_id        = $apiResponse['booking_id'];
		$booking->ils_start_date        = $startDate;
		$booking->ils_end_date          = $endDate;
		$booking->ils_pickup_library_id = $pickupBranch;
		$booking->ils_status            = $apiResponse['status'] ?? null;
		$booking->createdAt             = time();
		$booking->insert();
	}

	public static function filterBookableForPlacement(array $copies, ?int $patronLibraryId): array {
		require_once ROOT_DIR . '/sys/LibraryLocation/Location.php';

		$bookable = array_filter($copies, function ($item) use ($patronLibraryId): bool {
			if (empty($item['bookable']) || empty($item['isLibraryItem']) || empty($item['locationCode'])) {
				return false;
			}
			$owningLibrary = Location::getLibraryForCode($item['locationCode']);
			if (empty($owningLibrary) || empty($owningLibrary->enableBookingPlacement)) {
				return false;
			}
			// all users should see the booking button; it is the booking modal that we filter for.
			if ($patronLibraryId === null) {
				return true;
			}
			return (int)$owningLibrary->libraryId === $patronLibraryId;
		});
		return array_values($bookable);
	}

	/**
	 * Diff live ILS bookings against Aspen's stored copies, store any the patron made
	 * elsewhere, update any that changed, delete rows for bookings that no longer
	 * exist in Koha, and return a mapped array ready for display. The $staffModified
	 * flag surfaces bookings that were altered by staff after the patron placed them,
	 * and is null when the comparison could not be made.
	 */
	public static function syncAndMapBookings(User $patron, array $liveBookings): array {
		$storedById = self::loadStoredBookingsById($patron);
		$bookings = [];

		foreach ($liveBookings as $raw) {
			$bookingId = $raw['booking_id'];
			$entry = $storedById[$bookingId] ?? null;
			$changed = self::syncBookingRow($entry, $raw, $patron);

			$bookings[] = [
				'id'              => $bookingId,
				'recordId'        => $raw['biblio_id'],
				'itemId'          => $raw['item_id'],
				'startDate'       => $raw['start_date'],
				'endDate'         => $raw['end_date'],
				'status'          => $raw['status'] ?? null,
				'pickupLibraryId' => $raw['pickup_library_id'] ?? null,
				'staffModified'   => $changed,
			];
			unset($storedById[$bookingId]);
		}

		foreach ($storedById as $orphan) {
			$orphan->delete();
		}

		return $bookings;
	}

	/**
	 * Map Aspen's stored copies on their own, for when the ILS could not be reached.
	 * Nothing is written or deleted, and $staffModified is null throughout because
	 * there is no live data to compare against.
	 */
	public static function mapStoredBookings(User $patron): array {
		$bookings = [];
		foreach (self::loadStoredBookingsById($patron) as $stored) {
			$bookings[] = [
				'id'              => $stored->ils_booking_id,
				'recordId'        => self::getBareRecordId($stored->recordId),
				'itemId'          => $stored->itemId,
				'startDate'       => $stored->ils_start_date,
				'endDate'         => $stored->ils_end_date,
				'status'          => $stored->ils_status,
				'pickupLibraryId' => $stored->ils_pickup_library_id,
				'staffModified'   => null,
			];
		}
		return $bookings;
	}

	/**
	 * Merge each live ILS booking with its locally stored metadata (creation
	 * time, patron-placed original values) and the record's display fields, and flag
	 * whether the booking has already elapsed. Consumed by both the web account view
	 * and the API.
	 */
	public static function enrichBookings(User $patron, array $liveBookings): array {
		require_once ROOT_DIR . '/RecordDrivers/MarcRecordDriver.php';
		$storedById = self::loadStoredBookingsById($patron);
		$today = date('Y-m-d');
		$enriched = [];

		foreach ($liveBookings as $booking) {
			$stored = $storedById[$booking['id']] ?? null;
			$booking['userId']                  = $patron->id;
			$booking['createdAt']               = $stored->createdAt ?? null;
			$booking['originalStartDate']       = $stored->ils_start_date ?? null;
			$booking['originalEndDate']         = $stored->ils_end_date ?? null;
			$booking['originalPickupLibraryId'] = $stored->ils_pickup_library_id ?? null;
			$booking['pickupLibraryName']       = self::getPickupLibraryName($booking['pickupLibraryId'] ?? null);

			$driver = new MarcRecordDriver($patron->source . ':' . $booking['recordId']);
			if ($driver->isValid()) {
				$booking['title']    = $driver->getTitle();
				$booking['author']   = $driver->getPrimaryAuthor();
				$booking['coverUrl'] = $driver->getBookcoverUrl('medium', true);
				$booking['linkUrl']  = $driver->getLinkUrl();
			}

			$booking['isPast'] = in_array($booking['status'], ['completed', 'cancelled'], true)
				|| (!empty($booking['endDate']) && $booking['endDate'] < $today);

			$enriched[] = $booking;
		}

		return $enriched;
	}

	public static function getAvailability(User $patron, int $itemId, string $pickupBranch, ?int $excludeBookingId): array {
		$driver = $patron->getCatalogDriver();
		if (!$driver || !$driver->hasBookingsSupport()) {
			return ['bookedDates' => [], 'constraints' => ['maxPeriod' => 0, 'maxDate' => null]];
		}

		return $driver->getBookingAvailability($itemId, $patron, $pickupBranch, $excludeBookingId);
	}

	public static function getStoredBooking(User $patron, int $bookingId): ?Booking {
		$booking = new Booking();
		$booking->userId = $patron->id;
		$booking->ils_booking_id = $bookingId;

		return $booking->find(true) ? $booking : null;
	}

	public static function deleteStoredBooking(User $patron, int $bookingId): void {
		$booking = self::getStoredBooking($patron, $bookingId);
		if ($booking === null) {
			return;
		}

		$booking->delete();
	}

	public static function updateStoredBooking(User $patron, int $bookingId, string $startDate, string $endDate, ?string $pickupBranch): void {
		$booking = self::getStoredBooking($patron, $bookingId);
		if ($booking === null) {
			return;
		}

		$booking->ils_start_date        = $startDate;
		$booking->ils_end_date          = $endDate;
		$booking->ils_pickup_library_id = $pickupBranch;
		$booking->update();
	}

	public static function getPickupLibraryName(?string $branchCode): ?string {
		if (empty($branchCode)) {
			return null;
		}

		require_once ROOT_DIR . '/sys/LibraryLocation/Location.php';
		$pickupBranch = new Location();
		$pickupBranch->code = $branchCode;
		return $pickupBranch->find(true) ? $pickupBranch->displayName : $branchCode;
	}

	public static function getBareRecordId(string $recordId): string {
		return strpos($recordId, ':') > 0 ? explode(':', $recordId, 2)[1] : $recordId;
	}

	private static function loadStoredBookingsById(User $patron): array {
		$stored = new Booking();
		$stored->userId = $patron->id;
		$stored->find();
		$storedById = [];
		while ($stored->fetch()) {
			$storedById[$stored->ils_booking_id] = clone $stored;
		}
		return $storedById;
	}

	private static function syncBookingRow(?Booking $stored, array $raw, User $patron): ?bool {
		require_once ROOT_DIR . '/sys/Utils/DateUtils.php';
		if (empty($raw)) {
			return null;
		}

		$startDate = DateUtils::formatLocalDate($raw['start_date']);
		$endDate = DateUtils::formatLocalDate($raw['end_date']);
		if ($startDate === false || $endDate === false) {
			global $logger;
			$logger->log("Unable to parse dates for booking {$raw['booking_id']} from the ILS: {$raw['start_date']} to {$raw['end_date']}", Logger::LOG_ERROR);
			return null;
		}

		// Placed outside this Aspen, at the desk or in the staff client. Store it so the
		// patron's cached bookings are the whole set, not only the ones placed via Aspen.
		if ($stored === null) {
			self::storeBooking(
				$patron,
				(string)($raw['item_id'] ?? ''),
				(string)$raw['biblio_id'],
				$startDate,
				$endDate,
				$raw['pickup_library_id'] ?? null,
				$raw
			);
			return false;
		}

		// Cancel and update key their owning-library and circulation-rule lookups on the
		// cached itemId, so a staff reassignment has to land here too.
		$itemId = (string)($raw['item_id'] ?? '');

		$changed =
			$stored->ils_status !== ($raw['status'] ?? null) ||
			$stored->itemId !== $itemId ||
			!DateUtils::isSameInstant($stored->ils_start_date, $startDate) ||
			!DateUtils::isSameInstant($stored->ils_end_date, $endDate) ||
			$stored->ils_pickup_library_id !== ($raw['pickup_library_id'] ?? null);

		if ($changed) {
			$stored->ils_status            = $raw['status'] ?? null;
			$stored->itemId                = $itemId;
			$stored->ils_start_date        = $startDate;
			$stored->ils_end_date          = $endDate;
			$stored->ils_pickup_library_id = $raw['pickup_library_id'] ?? null;
			$stored->update();
		}

		return $changed;
	}
}
