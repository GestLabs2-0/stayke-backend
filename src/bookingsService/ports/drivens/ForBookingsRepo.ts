import type { GetBookingsFilter } from '@/src/types/bookings.types.js';
import type { Booking } from '../../app/schemas/Booking.js';

export interface ForBookingsRepo {
	findBookings(filter: GetBookingsFilter): Promise<[Booking[], number]>;
	findOne(idPda: string): Promise<Booking | null>;
}
