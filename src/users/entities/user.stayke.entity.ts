import { BaseEntity, Check, Column, Entity, PrimaryGeneratedColumn } from 'typeorm';

@Entity('stayke_users')
@Check(`CHAR_LENGTH(owner) >= 32`)
@Check(`CHAR_LENGTH(user_profile) >= 32`)
@Check(`CHAR_LENGTH(identity) >= 32`)
@Check(`CHAR_LENGTH(reputation) >= 32`)
@Check(`CHAR_LENGTH(active_stay) >= 32`)
export class User_stayke extends BaseEntity {
	@PrimaryGeneratedColumn('increment')
	id!: number;

	@Column({ type: 'varchar', length: 44, unique: true })
	owner!: string;

	@Column({ type: 'varchar', length: 44, unique: true })
	user_profile!: string;

	@Column({ type: 'varchar', length: 44, unique: true })
	identity!: string;

	@Column({ type: 'varchar', length: 44, unique: true })
	reputation!: string;

	@Column({ type: 'varchar', length: 78, default: '0' })
	deposited!: string;

	@Column({ type: 'varchar', length: 78, nullable: true })
	lending!: string;

	@Column({ type: 'varchar', length: 78, nullable: true })
	staked!: string;

	@Column({ type: 'boolean', default: false })
	is_verified!: boolean;

	@Column({ type: 'integer', nullable: true })
	listings!: number;

	@Column({ type: 'varchar', length: 44, nullable: true })
	active_stay!: string;

	@Column({ type: 'varchar', length: 30 })
	name!: string;

	@Column({ type: 'varchar', length: 30 })
	lastName!: string;

	@Column({ type: 'date' })
	dateOfBirth!: Date;

	@Column({ type: 'varchar' })
	email!: string;
}
