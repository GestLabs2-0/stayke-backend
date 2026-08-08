import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import {
	type FindOptionsWhere,
	LessThanOrEqual,
	MoreThanOrEqual,
	type Repository,
} from 'typeorm';

import type { Booking as OnChainBooking } from '@GestLabs2-0/stayke-escrow';
import {
	BOOKING_STATUS_MAP,
	type GetBookingsFilter,
} from '@/src/types/bookings.types.js';
import type { Booking } from '../../app/schemas/Booking.js';
import { Booking as BookingEntity } from '../../entities/bookings.entity.js';
import type { ForBookingsRepo } from '../../ports/drivens/ForBookingsRepo.js';

@Injectable()
export class BookingsRepo implements ForBookingsRepo {
	constructor(
		@InjectRepository(BookingEntity)
		private readonly repo: Repository<BookingEntity>,
	) {}

	findBookings(filter: GetBookingsFilter): Promise<[Booking[], number]> {
		const where: FindOptionsWhere<BookingEntity> = {};

		if (filter.host) where.host = filter.host;
		if (filter.guest) where.guest = filter.guest;
		if (filter.status) where.status = filter.status;
		if (filter.checkIn !== undefined) where.checkIn = MoreThanOrEqual(filter.checkIn);
		if (filter.checkOut !== undefined) where.checkOut = LessThanOrEqual(filter.checkOut);

		return this.repo.findAndCount({
			where,
			take: filter.limit ?? 10,
			skip: filter.offset ?? 0,
		});
	}

	findOne(idPda: string): Promise<Booking | null> {
		return this.repo.findOne({ where: { idPda } });
	}

	async upsertFromOnChain(idPda: string, data: OnChainBooking): Promise<void> {
		await this.repo.upsert(
			{
				idPda,
				property: data.property,
				guest: data.guest,
				host: data.host,
				totalPrice: Number(data.totalPrice),
				checkIn: Number(data.checkIn),
				checkOut: Number(data.checkOut),
				status: BOOKING_STATUS_MAP[data.status],
			},
			{
				conflictPaths: ['idPda'],
				skipUpdateIfNoValuesChanged: true,
			},
		);
	}
}
