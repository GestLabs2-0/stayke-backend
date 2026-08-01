import type { GetBookingsFilter } from '@/src/types/bookings.types.js';
import type { ForBookingsRepo } from '../ports/drivens/ForBookingsRepo.js';
import type { ForManagingBookings } from '../ports/drivers/ForManagingBookings.js';
import type { Booking } from './schemas/Booking.js';

export class BookingsCore implements ForManagingBookings {
	constructor(private readonly repo: ForBookingsRepo) {}

	getBookings(filter: GetBookingsFilter): Promise<[Booking[], number]> {
		return this.repo.findBookings(filter);
	}
}
