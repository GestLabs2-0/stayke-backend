import { Column, Entity } from 'typeorm';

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
}
