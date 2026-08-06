import { BaseEntity, Column, Entity, PrimaryColumn } from 'typeorm';

import type { BookingStatus } from '@/src/types/bookings.types.js';

@Entity('bookings')
export class Booking extends BaseEntity {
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

	@Column({ type: 'varchar', length: 20 })
	status!: BookingStatus;

	@Column({ type: 'boolean', default: false })
	resellable!: boolean;

	@Column({ type: 'boolean', default: false, name: 'guest_reviewed' })
	guestReviewed!: boolean;

	@Column({ type: 'boolean', default: false, name: 'host_reviewed' })
	hostReviewed!: boolean;
}
