import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { UsersStayke } from '@/src/users/entities/user.stayke.entity.js';
import { User } from '../../app/schemas/User.js';
import { findBy } from '../../app/types/findBy.type.js';
import type { ForUsersRepo } from '../../ports/drivens/ForUsersRepo.js';

@Injectable()
export class UserRepo implements ForUsersRepo {
	constructor(
		@InjectRepository(UsersStayke)
		private readonly repo: Repository<UsersStayke>,
	) {}

	async findOne(criteria: Partial<findBy>): Promise<User | null> {
		const where = Object.entries(criteria).map(([key, value]) => ({
			[key]: value,
		}));
		const user = await this.repo.findOne({ where });
		return user;
	}

	async findBy(criteria: Partial<findBy>): Promise<User[]> {
		const where = Object.entries(criteria).map(([key, value]) => ({
			[key]: value,
		}));
		const users = await this.repo.findBy(where);
		return users;
	}

	async find(limit?: number, offset?: number): Promise<[User[], number]> {
		const data = await this.repo.findAndCount({
			take: limit ?? 10,
			skip: offset ?? 0,
		});
		return data;
	}

	async saveEditUser(user: User): Promise<User> {
		const entity = this.toEntity(user);
		return await this.repo.save(entity);
	}

	private toEntity(user: User): UsersStayke {
		return Object.assign(new UsersStayke(), user);
	}

	async save(user: User): Promise<User> {
		const saved = await this.repo.save(this.toEntity(user));
		return saved;
	}
}
