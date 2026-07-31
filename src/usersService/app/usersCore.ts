import {
	BadRequestException,
	ConflictException,
	NotFoundException,
} from '@nestjs/common';
import { address } from '@solana/kit';

import type { ForUsersRepo } from '../ports/drivens/ForUsersRepo.js';
import type { ForManagingUsers } from '../ports/drivers/ForManagingUsers.js';
import type { CreateUser } from './schemas/CreateUser.js';
import type { EditUserDto } from './schemas/EditUser.js';
import type { User } from './schemas/User.js';

export class UsersCore implements ForManagingUsers {
	constructor(private readonly repo: ForUsersRepo) {}

	// TODO: eliminar este metodo y endpoint, ya no se usara
	async createNewUser(data: CreateUser): Promise<User> {
		this.solanaAddress(data.owner);

		const email = data.email?.toLowerCase();

		const verify = await this.repo.findOne({
			owner: data.owner,
			email,
		});

		if (verify) {
			if (verify.email === data.email) {
				throw new ConflictException(`Email ${data.email} is already registered`);
			}
			throw new ConflictException(`User with owner ${data.owner} already exists`);
		}

		const newUser: User = {
			...data,
			email,
			identity: null,
			// Dara error si la string esta vacia
			reputation: '',
			deposited: 0,
			userProfile: '',
			lending: 0,
			staked: 0,
			isVerified: false,
			diditSessionStatus: 'Not Started',
			listings: null,
			activeStay: null,
		};

		return this.repo.save(newUser);
	}

	async getUsers(limit?: number, offset?: number): Promise<[User[], number]> {
		return await this.repo.find(limit, offset);
	}

	async editUser(owner: string, data: EditUserDto): Promise<User> {
		this.solanaAddress(owner);

		const normalizedEmail = data.email?.toLowerCase();

		if (normalizedEmail) {
			const emailUser = await this.repo.findOne({ email: normalizedEmail });
			if (emailUser) {
				throw new ConflictException(`Email ${data.email} is already registered`);
			}
		}

		const findUser = await this.repo.findOne({ owner });

		if (!findUser) {
			throw new NotFoundException(`User with owner ${owner} not found`);
		}

		const newData = {
			...findUser,
			...data,
			...(normalizedEmail ? { email: normalizedEmail } : {}),
		};
		return this.repo.saveEditUser(newData);
	}

	private solanaAddress(addr: string): void {
		try {
			address(addr);
		} catch {
			throw new BadRequestException(`Invalid Solana address: ${addr}`);
		}
	}
}
