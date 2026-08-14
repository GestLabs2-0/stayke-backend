import { BaseEntity, Column, Entity, PrimaryColumn } from 'typeorm';

@Entity('bookings')
export class Booking extends BaseEntity {
	@PrimaryColumn({ type: 'varchar', length: 44, name: 'id_pda' })
	idPda!: string;

	@Column({ type: 'varchar', length: 44 })
	listing!: string;

	@Column({ type: 'varchar', length: 44 })
	guest!: string;

	@Column({ type: 'varchar', length: 44 })
	host!: string;

	@Column({ type: 'varchar', length: 44, unique: true })
	escrow!: string;

	@Column({ type: 'bigint', name: 'total_amount' })
	totalAmount!: number;

	@Column({ type: 'bigint', name: 'check_in' })
	checkIn!: number;

	@Column({ type: 'bigint', name: 'check_out' })
	checkOut!: number;

	@Column({ type: 'varchar', length: 20 })
	status!: 'En proceso' | 'Finalizado';

	@Column({ type: 'boolean', default: false })
	resellable!: boolean;

	@Column({ type: 'boolean', default: false, name: 'guest_reviewed' })
	guestReviewed!: boolean;

	@Column({ type: 'boolean', default: false, name: 'host_reviewed' })
	hostReviewed!: boolean;
}
