import { Column, Entity, JoinColumn, OneToOne, PrimaryColumn } from 'typeorm';

import {
	DisputeParty,
	DisputeState,
	PenaltySeverity,
} from '@GestLabs2-0/stayke-disputes';
import { Booking } from '@/src/bookingsService/entities/bookings.entity.js';
import { BaseEntityDates } from '@/src/shared/entities/base.entity.js';

export enum Judgement {
	GuestFavored,
	HostFavored,
	NoFaultFound,
	MaliciousClaim,
}

@Entity('disputes')
export class Disputes extends BaseEntityDates {
	@PrimaryColumn({ type: 'varchar', length: 44, name: 'dispute_pda' })
	disputePda!: string;

	@Column({ type: 'varchar', length: 44, unique: true, name: 'booking_pda' })
	bookingPda!: string;

	@OneToOne(() => Booking)
	@JoinColumn({ name: 'booking_pda', referencedColumnName: 'idPda' })
	booking!: Booking;

	@Column({
		type: 'enum',
		enum: DisputeParty,
		nullable: false,
		name: 'opened_by',
	})
	openedBy!: DisputeParty;

	@Column({ type: 'bigint', nullable: false, name: 'opened_at' })
	openedAt!: number;

	@Column({ type: 'date', name: 'opened_at_date' })
	openedAtDate!: Date;

	@Column({ type: 'enum', enum: DisputeState, name: 'state', nullable: false })
	state!: DisputeState;

	@Column({ type: 'enum', enum: Judgement, nullable: true, name: 'judgement' })
	judgement!: Judgement | null;

	@Column({
		type: 'enum',
		enum: PenaltySeverity,
		nullable: true,
		name: 'severity',
	})
	severity!: PenaltySeverity | null;
}
