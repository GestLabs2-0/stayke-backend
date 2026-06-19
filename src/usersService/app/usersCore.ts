import type { ForUsersRepo } from '../ports/drivens/ForUsersRepo.js';
import type { ForManagingUsers } from '../ports/drivers/ForManagingUsers.js';
import type { CreateUserDto } from './schemas/CreateUser.js';
import type { EditUserDto } from './schemas/EditUser.js';
import type { User } from './schemas/User.js';

export class UsersCore implements ForManagingUsers {
	constructor(private readonly repo: ForUsersRepo) {}

	async createNewUser(data: CreateUserDto): Promise<User | null> {
		const exist = await this.repo.findByOwner(data.owner);
		if (exist) {
			throw new Error('User Already Exists');
		}
		const mail = await this.repo.findByEmail(data.email);
		if (mail) {
			throw new Error('Email Already Exist');
		}

		return this.repo.save(data);
	}

	async getUsers(): Promise<User[]> {
		return await this.repo.find();
	}

	async editUser(owner: string, data: EditUserDto): Promise<User | null> {
		const findUser = await this.repo.findByOwner(owner);

		if (!findUser) {
			throw new Error('User not found');
		}

		if (data.email) {
			const emailVerify = await this.repo.findByEmail(data.email);

			if (emailVerify) {
				throw new Error('This email is already registered');
			}
		}

		const newData = Object.assign(findUser, data);
		return this.repo.save(newData);
	}
}
