import { BadRequestException, NotFoundException } from '@nestjs/common';
import { address } from '@solana/kit';

import type { GetBookingsFilter } from '@/src/types/bookings.types.js';
import type { ForBookingsRepo } from '../ports/drivens/ForBookingsRepo.js';
import type { ForManagingBookings } from '../ports/drivers/ForManagingBookings.js';
import type { Booking } from './schemas/Booking.js';

export class BookingsCore implements ForManagingBookings {
	constructor(private readonly repo: ForBookingsRepo) {}

	getBookings(filter: GetBookingsFilter): Promise<[Booking[], number]> {
		return this.repo.findBookings(filter);
	}

	async getOneBooking(idPda: string): Promise<Booking> {
		const booking = await this.repo.findOne(idPda);
		if (!booking) {
			throw new NotFoundException(`Booking with idPda ${idPda} not found`);
		}
		return booking;
	}
}
