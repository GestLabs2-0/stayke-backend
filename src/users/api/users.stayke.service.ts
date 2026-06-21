import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { address } from '@solana/kit';
import { Repository } from 'typeorm';

import { User_stayke } from '../entities/user.stayke.entity.js';
import { CreateUserDto } from '../schemas/user.stayke.schema.js';
import { userUpdateDto } from '../schemas/user.update.schema.js';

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

	async editUser(owner: string, data: userUpdateDto): Promise<User_stayke> {
		try {
			address(owner);
		} catch {
			throw new BadRequestException('Invalid Solana Address');
		}
		const findUser = await this.userStaykeRepository.findOne({
			where: { owner },
		});

		if (!findUser) {
			throw new NotFoundException('User not found');
		}

		const newData = Object.assign(findUser, data);
		return this.userStaykeRepository.save(newData);
	}
}
