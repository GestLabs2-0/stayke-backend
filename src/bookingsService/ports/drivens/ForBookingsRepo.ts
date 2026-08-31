import type {
	BookingStatus,
	Booking as OnChainBooking,
} from '@GestLabs2-0/stayke-escrow';
import type {
	BookedDateRange,
	GetBookedDatesFilter,
	GetBookingsFilter,
	OnChainBookingDates,
} from '@/src/types/bookings.types.js';
import type { Booking, BookingRelations } from '../../app/schemas/Booking.js';

export interface ForBookingsRepo {
	findBookings(filter: GetBookingsFilter): Promise<[BookingRelations[], number]>;
	findBookedDates(filter: GetBookedDatesFilter): Promise<BookedDateRange[]>;
	findOne(idPda: string): Promise<Booking | null>;
	upsertFromOnChain(
		idPda: string,
		data: OnChainBooking,
		dates: OnChainBookingDates,
		escrow: string,
	): Promise<void>;
	updateStatus(idPda: string, status: BookingStatus): Promise<void>;
}
