import { BookingStatus } from '@GestLabs2-0/stayke-escrow';

export interface GetBookingsFilter {
	host?: string;
	guest?: string;
	status?: BookingStatus;
	checkIn?: number;
	checkOut?: number;
	limit?: number;
	offset?: number;
}
