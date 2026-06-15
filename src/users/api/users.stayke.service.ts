import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { User_stayke } from '../entities/user.stayke.entity.js';
import { CreateUserDto } from '../schemas/user.stayke.schema.js';

@Injectable()
export class UsersStaykeService {
	constructor(
		@InjectRepository(User_stayke)
		private readonly userStaykeRepository: Repository<User_stayke>,
	) {}

	async createNewUser(data: CreateUserDto): Promise<User_stayke> {
		const newUser = this.userStaykeRepository.create(data);
		return this.userStaykeRepository.save(newUser);
	}
}
