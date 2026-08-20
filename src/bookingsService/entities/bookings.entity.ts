import { Column, Entity, PrimaryColumn } from 'typeorm';

import { BookingStatus } from '@GestLabs2-0/stayke-escrow';
import { BaseEntityDates } from '@/src/shared/entities/base.entity.js';

@Entity('bookings')
export class Booking extends BaseEntityDates {
	@PrimaryColumn({ type: 'varchar', length: 44, name: 'id_pda' })
	idPda!: string;

	@Column({ type: 'varchar', length: 44 })
	property!: string;

	@Column({ type: 'varchar', length: 44 })
	guest!: string;

	@Column({ type: 'varchar', length: 44 })
	host!: string;

	@Column({ type: 'varchar', length: 44, unique: true })
	escrow!: string;

	@Column({ type: 'bigint', name: 'total_price' })
	totalPrice!: number;

	@Column({ type: 'bigint', name: 'check_in' })
	checkIn!: number;

	@Column({ type: 'bigint', name: 'check_out' })
	checkOut!: number;

	@Column({ type: 'date', name: 'check_in_date' })
	checkInDate!: Date;

	@Column({ type: 'date', name: 'check_out_date' })
	checkOutDate!: Date;

	@Column({ type: 'enum', enum: BookingStatus })
	status!: BookingStatus;

	@Column({ type: 'boolean', default: false })
	resellable!: boolean;

	@Column({ type: 'boolean', default: false, name: 'guest_reviewed' })
	guestReviewed!: boolean;

	@Column({ type: 'boolean', default: false, name: 'host_reviewed' })
	hostReviewed!: boolean;
}
