import { Column, Entity, JoinColumn, ManyToOne, PrimaryColumn } from 'typeorm';

import { BookingStatus } from '@GestLabs2-0/stayke-escrow';
import { Property } from '@/src/propertiesService/entities/property.entity.js';
import { BaseEntityDates } from '@/src/shared/entities/base.entity.js';
import { UsersStayke } from '@/src/usersService/entities/user.entity.js';

@Entity('bookings')
export class Booking extends BaseEntityDates {
	@PrimaryColumn({ type: 'varchar', length: 44, name: 'id_pda' })
	idPda!: string;

	@Column({ type: 'varchar', length: 44 })
	property_pda!: string;

	@ManyToOne(() => Property)
	@JoinColumn({ name: 'property_pda', referencedColumnName: 'pda' })
	property!: Property;

	@Column({ type: 'varchar', length: 44 })
	guest_profile_pda!: string;

	@ManyToOne(() => UsersStayke)
	@JoinColumn({ name: 'guest_profile_pda', referencedColumnName: 'user_profile' })
	guest!: UsersStayke;

	@Column({ type: 'varchar', length: 44 })
	host_profile_pda!: string;

	@ManyToOne(() => UsersStayke)
	@JoinColumn({ name: 'host_profile_pda', referencedColumnName: 'user_profile' })
	host!: UsersStayke;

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
}
