import { CreateUserDto } from '../../app/schemas/CreateUser.js';
import type { User } from '../../app/schemas/User.js';

export interface ForUsersRepo {
	findBy(criteria: Record<string, string>): Promise<User | null>;
	save(user: CreateUserDto): Promise<User>;
	saveEditUser(user: User): Promise<User>;
	find(): Promise<User[]>;
}
