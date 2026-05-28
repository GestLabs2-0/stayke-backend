import * as bcrypt from 'bcryptjs';
import { BeforeInsert, Column, Entity } from 'typeorm';

import { BaseEntity } from '@/shared/entities/base.entity.js';

@Entity('users')
export class User extends BaseEntity {
	@Column({ type: 'varchar', length: 60, unique: true })
	username!: string;

	@Column({ type: 'varchar', length: 100, select: false })
	password!: string;

	@Column({ type: 'varchar', length: 150 })
	email!: string;

	@Column({ type: 'varchar', length: 100 })
	first_name!: string;

	@Column({ type: 'varchar', length: 100, nullable: true })
	last_name!: string | null;

	@Column({ type: 'varchar', length: 50 })
	phone!: string;

	@Column({ type: 'boolean', default: true })
	active!: boolean;

	@Column({ type: 'timestamp', nullable: true })
	last_login!: Date | null;

	@BeforeInsert()
	async encryptPassword() {
		const salt = await bcrypt.genSalt(10);
		this.password = await bcrypt.hash(this.password, salt);
	}

	async comparePassword(password: string): Promise<boolean> {
		return bcrypt.compare(password, this.password);
	}
}
