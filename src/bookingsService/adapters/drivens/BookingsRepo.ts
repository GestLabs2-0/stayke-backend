import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { LessThanOrEqual, MoreThanOrEqual, Not, type Repository } from 'typeorm';

import {
	BookingStatus,
	type Booking as OnChainBooking,
} from '@GestLabs2-0/stayke-escrow';
import type {
	BookedDateRange,
	GetBookedDatesFilter,
	GetBookingsFilter,
	OnChainBookingDates,
} from '@/src/types/bookings.types.js';
import type { Booking, BookingRelations } from '../../app/schemas/Booking.js';
import { Booking as BookingEntity } from '../../entities/bookings.entity.js';
import type { ForBookingsRepo } from '../../ports/drivens/ForBookingsRepo.js';

@Injectable()
export class BookingsRepo implements ForBookingsRepo {
	constructor(
		@InjectRepository(BookingEntity)
		private readonly repo: Repository<BookingEntity>,
	) {}

	findBookings(filter: GetBookingsFilter): Promise<[BookingRelations[], number]> {
		const where: Record<string, unknown> = {};

		if (filter.host) where.host_profile_pda = filter.host;
		if (filter.guest) where.guest_profile_pda = filter.guest;
		if (filter.status !== undefined) where.status = filter.status;
		if (filter.checkIn !== undefined) where.checkIn = MoreThanOrEqual(filter.checkIn);
		if (filter.checkOut !== undefined) where.checkOut = LessThanOrEqual(filter.checkOut);

		return this.repo.findAndCount({
			where,
			take: filter.limit ?? 10,
			skip: filter.offset ?? 0,
			relations: ['property', 'guest', 'host'],
			select: {
				idPda: true,
				property_pda: true,
				status: true,
				resellable: true,
				property: {
					title: true,
					price: true,
					pda: true,
					imageKey: true,
					address: true,
					city: true,
					countryCode: true,
				},
				checkIn: true,
				checkInDate: true,
				checkOut: true,
				checkOutDate: true,
				totalPrice: true,
				guest_profile_pda: true,
				escrow: true,
				guest: {
					name: true,
					owner: true,
					lastName: true,
					userProfile: true,
					reputation: true,
					deposited: true,
				},
				host_profile_pda: true,
				host: {
					name: true,
					owner: true,
					lastName: true,
					userProfile: true,
					reputation: true,
					deposited: true,
				},
			},
		});
	}

	async findBookedDates(filter: GetBookedDatesFilter): Promise<BookedDateRange[]> {
		const rows = await this.repo.find({
			where: {
				property_pda: filter.property,
				status: Not(BookingStatus.Cancelled),
				checkInDate: LessThanOrEqual(filter.to),
				checkOutDate: MoreThanOrEqual(filter.from),
			},
			order: { checkInDate: 'ASC' },
		});

		const toDateString = (value: Date | string): string =>
			typeof value === 'string' ? value : value.toISOString().slice(0, 10);

		return rows.map(row => ({
			checkIn: toDateString(row.checkInDate),
			checkOut: toDateString(row.checkOutDate),
		}));
	}

	findOne(idPda: string): Promise<Booking | null> {
		return this.repo.findOne({ where: { idPda } });
	}

	async upsertFromOnChain(
		idPda: string,
		data: OnChainBooking,
		dates: OnChainBookingDates,
		escrow: string,
	): Promise<void> {
		await this.repo.upsert(
			{
				idPda,
				property_pda: data.property,
				guest_profile_pda: data.guest,
				host_profile_pda: data.host,
				totalPrice: Number(data.totalPrice),
				checkIn: Number(data.checkIn),
				checkOut: Number(data.checkOut),
				checkInDate: dates.checkInDate,
				checkOutDate: dates.checkOutDate,
				status: data.status,
				escrow,
			},
			{
				conflictPaths: ['idPda'],
				skipUpdateIfNoValuesChanged: true,
			},
		);
	}

	async updateStatus(idPda: string, status: BookingStatus): Promise<void> {
		await this.repo.update({ idPda }, { status });
	}
}
