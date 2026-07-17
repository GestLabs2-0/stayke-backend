import { HttpException, HttpStatus, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DeepPartial, Repository } from 'typeorm';

import { UsersStayke } from '../entities/user.stayke.entity.js';
import { UserStaykeDto } from '../schemas/user.stayke.schema.js';
import { userUpdateDto } from '../schemas/user.update.schema.js';

@Injectable()
export class UsersStaykeService {
	constructor(
		@InjectRepository(UsersStayke)
		private readonly userStaykeRepository: Repository<UsersStayke>,
	) {}

	async createNewUser(data: UserStaykeDto): Promise<UsersStayke> {
		const findUser = await this.userStaykeRepository.findOne({
			where: { owner: data.owner },
		});

		if (findUser) {
			throw new HttpException('User already exist', HttpStatus.CONFLICT);
		}

		const emailVerify = await this.userStaykeRepository.findOne({
			where: { email: data.email },
		});

		if (emailVerify) {
			throw new HttpException('This email is already registered', HttpStatus.CONFLICT);
		}

		const newUser = this.userStaykeRepository.create(
			data as unknown as DeepPartial<UsersStayke>,
		);
		return this.userStaykeRepository.save(newUser);
	}

	async getUsers(): Promise<UsersStayke[]> {
		const users = await this.userStaykeRepository.find();
		return users;
	}

	async editUser(owner: string, data: userUpdateDto): Promise<UsersStayke> {
		const findUser = await this.userStaykeRepository.findOne({
			where: { owner },
		});

		if (!findUser) {
			throw new NotFoundException('User not found');
		}

		if (data.email) {
			const emailVerify = await this.userStaykeRepository.findOne({
				where: { email: data.email },
			});

			if (emailVerify) {
				throw new HttpException('This email is already registered', HttpStatus.CONFLICT);
			}
		}

		const newData = Object.assign(findUser, data);
		return this.userStaykeRepository.save(newData);
	}
}
