import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { User } from '../entities/user.entity.js';

@Injectable()
export class UsersService {
	constructor(
		@InjectRepository(User)
		private readonly userRepository: Repository<User>,
	) {}

	async findByUsername(username: string, selectPassword = false): Promise<User | null> {
		const qb = this.userRepository
			.createQueryBuilder('user')
			.where('user.username = :username', { username });

		if (selectPassword) {
			qb.addSelect('user.password');
		}

		return qb.getOne();
	}

	async findById(id: number): Promise<User | null> {
		return this.userRepository.findOne({ where: { id } });
	}

	async create(data: Partial<User>): Promise<User> {
		const user = this.userRepository.create(data);
		return this.userRepository.save(user);
	}

	async updateLastLogin(id: number): Promise<void> {
		await this.userRepository.update(id, { last_login: new Date() });
	}
}
