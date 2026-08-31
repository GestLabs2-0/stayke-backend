import { BaseEntity, Column, Entity, PrimaryColumn } from 'typeorm';

import type { DiditSessionStatus } from '@/src/types/didit.types.js';
// TODO: add field is_banned to
@Entity('users')
export class UsersStayke extends BaseEntity {
	@PrimaryColumn({ type: 'varchar', length: 44 })
	owner!: string;

	@Column({ type: 'varchar', length: 44, unique: true, nullable: true })
	identity!: string;

	@Column({ type: 'varchar', length: 44, unique: true, nullable: false })
	reputation!: string;

	@Column({
		type: 'varchar',
		length: 44,
		unique: true,
		name: 'user_profile',
		nullable: false,
	})
	userProfile!: string;

	@Column({ type: 'integer' })
	deposited!: number;

	@Column({ type: 'integer' })
	lending!: number;

	@Column({ type: 'integer' })
	staked!: number;

	@Column({ type: 'boolean', default: false, name: 'is_verified' })
	isVerified!: boolean;

	@Column({
		type: 'varchar',
		length: 30,
		default: 'Not Started',
		name: 'didit_session_status',
	})
	diditSessionStatus!: DiditSessionStatus;

	@Column({ type: 'integer', nullable: true })
	listings!: number;

	@Column({ type: 'varchar', length: 44, nullable: true, name: 'active_stay' })
	activeStay!: string;

	@Column({ type: 'varchar', length: 30 })
	name!: string;

	@Column({ type: 'varchar', length: 30 })
	lastName!: string;

	@Column({ type: 'varchar', length: 30 })
	phone!: string;

	@Column({ type: 'varchar', length: 500 })
	address!: string;

	@Column({ type: 'varchar', length: 2 })
	country!: string;

	@Column({ type: 'date' })
	dateOfBirth!: string;

	@Column({ type: 'varchar', length: 45, nullable: true, unique: true })
	email!: string;

	@Column({ type: 'varchar', length: 500, nullable: true, name: 'avatar_url' })
	avatarUrl!: string | null;
}
