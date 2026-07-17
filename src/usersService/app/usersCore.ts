import { address } from '@solana/kit';

import type { ForUsersRepo } from '../ports/drivens/ForUsersRepo.js';
import type { ForManagingUsers } from '../ports/drivers/ForManagingUsers.js';
import {
	EmailAlreadyExistsError,
	InvalidAddressError,
	UserAlreadyExistsError,
	UserNotFoundError,
} from './errors.js';
import type { CreateUserDto } from './schemas/CreateUser.js';
import type { EditUserDto } from './schemas/EditUser.js';
import type { User } from './schemas/User.js';

export class UsersCore implements ForManagingUsers {
	constructor(private readonly repo: ForUsersRepo) {}

	async createNewUser(data: CreateUserDto): Promise<User> {
		this.solanaAddress(data.owner);

		const email = data.email?.toLowerCase();

		const verify = await this.repo.findOne({
			owner: data.owner,
			email,
		});

		if (verify) {
			if (verify.email === data.email) {
				throw new EmailAlreadyExistsError(data.email);
			}
			throw new UserAlreadyExistsError(data.owner);
		}

		const newUser: User = {
			...data,
			email,
			identity: '',
			reputation: '',
			deposited: '',
			lending: null,
			staked: null,
			isVerified: false,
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
				throw new EmailAlreadyExistsError(data.email);
			}
		}

		const findUser = await this.repo.findOne({ owner });

		if (!findUser) {
			throw new UserNotFoundError(owner);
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
			throw new InvalidAddressError(addr);
		}
	}
}
