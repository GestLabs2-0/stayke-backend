import { Address } from '@solana/kit';

import { BookingStatus } from '@GestLabs2-0/stayke-escrow';

export interface GetBookingsFilter {
	host?: Address;
	guest?: Address;
	status?: BookingStatus;
	checkIn?: number;
	checkOut?: number;
	limit?: number;
	offset?: number;
}

/** Fechas (YYYY-MM-DD) ocupadas por una reserva no cancelada. */
export interface BookedDateRange {
	checkIn: string;
	checkOut: string;
}

/** Rango/filtro para consultar fechas ocupadas. */
export interface GetBookedDatesFilter {
	property: string;
	from: Date;
	to: Date;
}

/** Fechas calendarizadas derivadas de una reserva on-chain. */
export interface OnChainBookingDates {
	checkInDate: Date;
	checkOutDate: Date;
}
