import { BaseEntity, Column, Entity, PrimaryColumn } from 'typeorm';

@Entity('stayke_users')
export class UsersStayke extends BaseEntity {
	@PrimaryColumn({ type: 'varchar', length: 44 })
	owner!: string;

	@Column({ type: 'varchar', length: 44, unique: true, nullable: true })
	identity!: string;

	@Column({ type: 'varchar', length: 44, unique: true })
	reputation!: string;

	@Column({ type: 'varchar', length: 44, unique: true, name: 'user_profile' })
	userProfile!: string;

	@Column({ type: 'number' })
	deposited!: number;

	@Column({ type: 'number' })
	lending!: number;

	@Column({ type: 'number' })
	staked!: number;

	@Column({ type: 'boolean', default: false, name: 'is_verified' })
	isVerified!: boolean;

	@Column({ type: 'integer', nullable: true })
	listings!: number;

	@Column({ type: 'varchar', length: 44, nullable: true, name: 'active_stay' })
	activeStay!: string;

	@Column({ type: 'varchar', length: 30 })
	name!: string;

	@Column({ type: 'varchar', length: 30 })
	lastName!: string;

	@Column({ type: 'date' })
	dateOfBirth!: string;

	@Column({ type: 'varchar', length: 45, nullable: true, unique: true })
	email!: string;
}
