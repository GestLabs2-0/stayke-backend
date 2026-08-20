import type { BookedDateRange, GetBookingsFilter } from '@/src/types/bookings.types.js';
import type { Booking } from '../../app/schemas/Booking.js';

export interface ForManagingBookings {
	getBookings(filter: GetBookingsFilter): Promise<[Booking[], number]>;
	getBookedDates(property: string, from?: Date, to?: Date): Promise<BookedDateRange[]>;
	getOneBooking(idPda: string): Promise<Booking>;
}
