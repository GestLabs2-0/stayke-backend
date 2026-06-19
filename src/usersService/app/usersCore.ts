import { address } from '@solana/kit';
import type { ForUsersRepo } from '../ports/drivens/ForUsersRepo.js';
import type { ForManagingUsers } from '../ports/drivers/ForManagingUsers.js';
import type { CreateUserDto } from './schemas/CreateUser.js';
import type { EditUserDto } from './schemas/EditUser.js';
import type { User } from './schemas/User.js';

export class UsersCore implements ForManagingUsers {
	constructor(private readonly repo: ForUsersRepo) {}

	async createNewUser(data: CreateUserDto): Promise<User | null> {
		try {
			address(data.owner);
		} catch {
			throw new Error('Invalid owner address');
		}

		const verify = await this.repo.findBy({
			owner: data.owner,
			email: data.email,
		});

		if (verify) {
			if (verify.email === data.email) {
				throw new Error('Email Already Exist');
			}
			throw new Error('User Already Exist');
		}

		return this.repo.save(data);
	}

	async getUsers(): Promise<User[]> {
		return await this.repo.find();
	}

	async editUser(owner: string, data: EditUserDto): Promise<User | null> {
		try {
			address(owner);
		} catch {
			throw new Error('Invalid owner address');
		}

		const findUser = await this.repo.findBy({ owner });

		if (!findUser) {
			throw new Error('User not found');
		}

		if (data.email) {
			const emailUser = await this.repo.findBy({ email: data.email });
			if (emailUser) {
				throw new Error('This email is already registered');
			}
		}

		const newData = Object.assign(findUser, data);
		return this.repo.saveEditUser(newData);
	}
}
