import { CreateUserDto } from '../../app/schemas/CreateUser.js';
import type { User } from '../../app/schemas/User.js';

export interface ForUsersRepo {
	findByOwner(owner: string): Promise<User | null>;
	findByEmail(email: string): Promise<User | null>;
	save(user: User | CreateUserDto): Promise<User>;
	find(): Promise<User[]>;
}
