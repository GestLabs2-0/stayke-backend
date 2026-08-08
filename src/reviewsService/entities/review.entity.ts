import { Column, Entity, JoinColumn, ManyToOne } from 'typeorm';

import { Booking } from '@/src/bookingsService/entities/bookings.entity.js';
import { BaseEntity } from '@/src/shared/entities/base.entity.js';
import { UsersStayke } from '@/src/usersService/entities/user.stayke.entity.js';

@Entity('reviews')
export class Review extends BaseEntity {
	@ManyToOne(() => Booking)
	@JoinColumn({ name: 'booking_pubkey', referencedColumnName: 'idPda' })
	booking!: Booking;

	@Column({ type: 'varchar', length: 44, name: 'booking_pubkey' })
	bookingPubkey!: string;

	@ManyToOne(() => UsersStayke, { createForeignKeyConstraints: false })
	@JoinColumn({ name: 'author_pubkey', referencedColumnName: 'owner' })
	author!: UsersStayke;

	@Column({ type: 'varchar', length: 44, name: 'author_pubkey' })
	authorPubkey!: string;

	@Column({ type: 'smallint' })
	score!: number;

	@Column({ type: 'text' })
	comment!: string;

	@Column({ type: 'varchar', length: 5 })
	role!: 'host' | 'guest';

	@Column({ type: 'char', length: 64, name: 'hashed_value' })
	hashedValue!: string;
}
