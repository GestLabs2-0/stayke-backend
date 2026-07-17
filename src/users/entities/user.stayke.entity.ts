import { BaseEntity, Column, Entity, PrimaryColumn } from 'typeorm';

@Entity('stayke_users')
export class UsersStayke extends BaseEntity {
	@PrimaryColumn({ type: 'varchar', length: 44 })
	owner!: string;

	@Column({ type: 'varchar', length: 44, unique: true })
	identity!: string;

	@Column({ type: 'varchar', length: 44, unique: true })
	reputation!: string;

	@Column({ type: 'varchar', length: 78 })
	deposited!: string;

	@Column({ type: 'varchar', length: 78, nullable: true })
	lending!: string;

	@Column({ type: 'varchar', length: 78, nullable: true })
	staked!: string;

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
