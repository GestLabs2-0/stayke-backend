import {
	Column,
	CreateDateColumn,
	Entity,
	JoinColumn,
	ManyToOne,
	PrimaryGeneratedColumn,
	UpdateDateColumn,
} from 'typeorm';

import { UsersStayke } from '@/src/usersService/entities/user.stayke.entity.js';

@Entity('properties')
export class Property {
	@PrimaryGeneratedColumn('uuid')
	id!: string;

	@ManyToOne(() => UsersStayke)
	@JoinColumn({ name: 'host_id', referencedColumnName: 'owner' })
	host!: UsersStayke;

	@Column({ type: 'varchar', length: 44, name: 'host_id' })
	hostId!: string;

	@Column({ type: 'varchar', length: 255 })
	title!: string;

	@Column({ type: 'text' })
	description!: string;

	@Column({ type: 'varchar', length: 50, name: 'property_type' })
	propertyType!: string;

	@Column({ type: 'char', length: 2, name: 'country_code' })
	countryCode!: string;

	@Column({ type: 'varchar', length: 100 })
	city!: string;

	@Column({ type: 'varchar', length: 100 })
	state!: string;

	@Column({ type: 'text' })
	address!: string;

	@Column({ type: 'text', nullable: true, name: 'address_hint' })
	addressHint!: string;

	@Column({ type: 'decimal', precision: 10, scale: 7 })
	latitude!: number;

	@Column({ type: 'decimal', precision: 10, scale: 7 })
	longitude!: number;

	@Column({ type: 'smallint', name: 'max_guest' })
	maxGuest!: number;

	@Column({ type: 'smallint' })
	bedrooms!: number;

	@Column({ type: 'smallint' })
	bathrooms!: number;

	@Column({ type: 'decimal', precision: 10, scale: 2 })
	price!: number;

	@Column({ type: 'smallint', name: 'min_nights' })
	minNights!: number;

	@Column({ type: 'smallint', name: 'max_nights' })
	maxNights!: number;

	@Column({ type: 'time', name: 'checkin_time' })
	checkinTime!: string;

	@Column({ type: 'time', name: 'checkout_time' })
	checkoutTime!: string;

	@Column({ type: 'text', nullable: true, name: 'house_rules' })
	houseRules!: string;

	@Column({ type: 'char', length: 64, name: 'hashed_value' })
	hashedValue!: string;

	@CreateDateColumn({ type: 'timestamp', name: 'created_at' })
	createdAt!: Date;

	@UpdateDateColumn({ type: 'timestamp', name: 'updated_at' })
	updatedAt!: Date;
}
