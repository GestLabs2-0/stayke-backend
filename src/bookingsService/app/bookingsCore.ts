import { BadRequestException, NotFoundException } from '@nestjs/common';
import { address } from '@solana/kit';

import type { BookedDateRange, GetBookingsFilter } from '@/src/types/bookings.types.js';
import type { ForBookingsRepo } from '../ports/drivens/ForBookingsRepo.js';
import type { ForManagingBookings } from '../ports/drivers/ForManagingBookings.js';
import type { Booking, BookingRelations } from './schemas/Booking.js';

/** Rango por defecto para consultar fechas ocupadas: 6 meses hacia adelante. */
const BOOKED_DATES_DEFAULT_MONTHS = 6;

export class BookingsCore implements ForManagingBookings {
	constructor(private readonly repo: ForBookingsRepo) {}

	getBookings(filter: GetBookingsFilter): Promise<[BookingRelations[], number]> {
		return this.repo.findBookings(filter);
	}

	getBookedDates(property: string, from?: Date, to?: Date): Promise<BookedDateRange[]> {
		this.assertValidAddress(property, 'property');

		const start = from ?? new Date();
		const end = to ?? this.addMonths(start, BOOKED_DATES_DEFAULT_MONTHS);

		if (end <= start) {
			throw new BadRequestException('to must be after from');
		}

		return this.repo.findBookedDates({ property, from: start, to: end });
	}

	async getOneBooking(idPda: string): Promise<Booking> {
		this.assertValidAddress(idPda, 'idPda');

		const booking = await this.repo.findOne(idPda);
		if (!booking) {
			throw new NotFoundException(`Booking with idPda ${idPda} not found`);
		}
		return booking;
	}

	private assertValidAddress(value: string, field: string): void {
		try {
			address(value);
		} catch {
			throw new BadRequestException(`${field} must be a valid Solana address`);
		}
	}

	private addMonths(date: Date, months: number): Date {
		const result = new Date(date);
		result.setUTCMonth(result.getUTCMonth() + months);
		return result;
	}
}
