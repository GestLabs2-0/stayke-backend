import { Column, Entity, JoinColumn, ManyToOne } from 'typeorm';

import { Booking } from '@/src/bookingsService/entities/bookings.entity.js';
import { Property } from '@/src/propertiesService/entities/property.entity.js';
import { BaseEntity } from '@/src/shared/entities/base.entity.js';
import { UsersStayke } from '@/src/usersService/entities/user.entity.js';

@Entity('reviews')
export class Reviews extends BaseEntity {
	@Column({ type: 'varchar', length: 44, name: 'user_pda' })
	userPda!: string;

	@ManyToOne(() => UsersStayke)
	@JoinColumn({ name: 'user_pda', referencedColumnName: 'owner' })
	user!: UsersStayke;

	@Column({ type: 'varchar', length: 44, name: 'booking_pda' })
	bookingPda!: string;

	@ManyToOne(() => Booking)
	@JoinColumn({ name: 'booking_pda', referencedColumnName: 'idPda' })
	booking!: Booking;

	@Column({ type: 'varchar', length: 44, name: 'property_pda' })
	propertyPda!: string;

	@ManyToOne(() => Property)
	@JoinColumn({ name: 'property_pda', referencedColumnName: 'pda' })
	property!: Property;

	@Column({ type: 'varchar', length: 44, name: 'reviewer_pda' })
	reviewerPda!: string;

	@ManyToOne(() => UsersStayke)
	@JoinColumn({ name: 'reviewer_pda', referencedColumnName: 'owner' })
	reviewer!: UsersStayke;

	@Column({ type: 'boolean', name: 'is_host_review', default: false })
	isHostReview!: boolean;

	@Column({ type: 'smallint' })
	score!: number;

	@Column({ type: 'varchar', length: 1000 })
	comment!: string;
}
