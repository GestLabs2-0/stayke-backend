import { address } from '@solana/kit';
import type { ForUsersRepo } from '../ports/drivens/ForUsersRepo.js';
import type { ForManagingUsers } from '../ports/drivers/ForManagingUsers.js';
import type { CreateUserDto } from './schemas/CreateUser.js';
import type { EditUserDto } from './schemas/EditUser.js';
import type { User } from './schemas/User.js';

export class UsersCore implements ForManagingUsers {
	constructor(private readonly repo: ForUsersRepo) {}

	async createNewUser(data: CreateUserDto): Promise<User | null> {
		this.solanaAddress(data.owner);

		const verify = await this.repo.findOne({
			owner: data.owner,
			email: data.email,
		});

		if (verify) {
			if (verify.email === data.email) {
				throw new Error('Email Already Exist');
			}
			throw new Error('User Already Exist');
		}

		const newUser: User = {
			...data,
			identity: '',
			reputation: '',
			deposited: '',
			lending: null,
			staked: null,
			is_verified: false,
			listings: null,
			active_stay: null,
		};

		return this.repo.save(newUser);
	}

	async getUsers(limit?: number, offset?: number): Promise<User[]> {
		return await this.repo.find(limit, offset);
	}

	async editUser(owner: string, data: EditUserDto): Promise<User | null> {
		this.solanaAddress(owner);

		if (data.email) {
			const emailUser = await this.repo.findOne({ email: data.email });
			if (emailUser) {
				throw new Error('This email is already registered');
			}
		}

		const findUser = await this.repo.findOne({ owner });

		if (!findUser) {
			throw new Error('User not found');
		}

		const newData = Object.assign(findUser, data);
		return this.repo.saveEditUser(newData);
	}

	private solanaAddress(addr: string): void {
		try {
			address(addr);
		} catch {
			throw new Error('Invalid owner address');
		}
	}
}
