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

	async findByOwner(owner: string): Promise<User | null> {
		const user = await this.repo.findOne({
			where: { owner },
		});
		return user;
	}

	async findByEmail(email: string): Promise<User | null> {
		const user = await this.repo.findOne({
			where: { email },
		});
		return user;
	}

	async find(): Promise<User[]> {
		const data = await this.repo.find();
		return data;
	}

	async save(user: User | CreateUserDto): Promise<User> {
		const entity = new UsersStayke();
		entity.owner = user.owner;
		entity.name = user.name;
		entity.lastName = user.lastName;
		entity.dateOfBirth = user.dateOfBirth;
		entity.email = (user as User).email ?? '';
		entity.identity = (user as User).identity ?? '';
		entity.reputation = (user as User).reputation ?? '';
		entity.deposited = (user as User).deposited ?? '0';

		const saved = await this.repo.save(entity);
		return saved;
	}
}
