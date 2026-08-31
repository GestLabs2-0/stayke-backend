import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import type { Admin } from '../../app/schemas/Admin.js';
import { Admin as AdminEntity } from '../../entities/admin.entity.js';
import type { ForAdminsRepo } from '../../ports/drivens/ForAdminsRepo.js';

@Injectable()
export class AdminsRepo implements ForAdminsRepo {
	constructor(
		@InjectRepository(AdminEntity)
		private readonly repo: Repository<AdminEntity>,
	) {}

	save(admin: Admin): Promise<Admin> {
		const entity = Object.assign(new AdminEntity(), admin);
		return this.repo.save(entity);
	}

	findOne(criteria: Partial<Admin>): Promise<Admin | null> {
		const where = Object.entries(criteria).map(([key, value]) => ({
			[key]: value,
		}));
		return this.repo.findOne({ where });
	}

	find(limit?: number, offset?: number): Promise<[Admin[], number]> {
		return this.repo.findAndCount({
			take: limit ?? 10,
			skip: offset ?? 0,
		});
	}

	delete(id: number): Promise<void> {
		return this.repo.delete(id).then(() => undefined);
	}
}
