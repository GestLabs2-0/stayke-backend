import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { UsersStayke } from '@/src/users/entities/user.stayke.entity.js';
import { CreateUserDto } from '../../app/schemas/CreateUser.js';
import { User } from '../../app/schemas/User.js';
import type { ForUsersRepo } from '../../ports/drivens/ForUsersRepo.js';

@Injectable()
export class UserRepo implements ForUsersRepo {
	constructor(
		@InjectRepository(UsersStayke)
		private readonly repo: Repository<UsersStayke>,
	) {}

	async findBy(criteria: Record<string, string>): Promise<User | null> {
		const where = Object.entries(criteria).map(([key, value]) => ({
			[key]: value,
		}));
		const user = await this.repo.findOne({ where });
		return user;
	}

	async find(): Promise<User[]> {
		const data = await this.repo.find();
		return data;
	}

	async saveEditUser(user: User): Promise<User> {
		const entity = new UsersStayke();
		Object.assign(entity, user);
		const saved = await this.repo.save(entity);
		return saved;
	}

	async save(user: CreateUserDto): Promise<User> {
		const newUser = {
			...user,
			identity: '',
			reputation: '',
			deposited: '',
		};
		const saved = await this.repo.save(newUser);
		return saved;
	}
}
