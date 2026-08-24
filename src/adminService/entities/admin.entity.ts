import bcrypt from 'bcryptjs';
import { BeforeInsert, BeforeUpdate, Column, Entity } from 'typeorm';

import { BaseEntity } from '@/src/shared/entities/base.entity.js';

export enum AdminRole {
	SUPER_ADMIN = 'SUPER_ADMIN',
	ADMIN = 'ADMIN',
}

@Entity('admins')
export class Admin extends BaseEntity {
	@Column({ type: 'varchar', length: 255, unique: true })
	email!: string;

	@Column({ type: 'varchar', length: 255 })
	password!: string;

	@Column({ type: 'enum', enum: AdminRole, default: AdminRole.ADMIN })
	rol!: AdminRole;

	@BeforeInsert()
	@BeforeUpdate()
	async hashPassword(): Promise<void> {
		if (this.password && !this.password.startsWith('$2')) {
			this.password = await bcrypt.hash(this.password, 10);
		}
	}

	validatePassword(plain: string): Promise<boolean> {
		return bcrypt.compare(plain, this.password);
	}
}
