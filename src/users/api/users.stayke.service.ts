import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DeepPartial, Repository } from 'typeorm';

import { User_stayke } from '../entities/user.stayke.entity.js';
import { UserStaykeDto } from '../schemas/user.stayke.schema.js';

@Injectable()
export class UsersStaykeService {
	constructor(
		@InjectRepository(User_stayke)
		private readonly userStaykeRepository: Repository<User_stayke>,
	) {}

	async create(data: UserStaykeDto): Promise<User_stayke> {
		const user = this.userStaykeRepository.create(
			data as unknown as DeepPartial<User_stayke>,
		);
		return this.userStaykeRepository.save(user);
	}

	async findByOwner(owner: string): Promise<User_stayke | null> {
		return this.userStaykeRepository.findOne({ where: { owner } });
	}
}
