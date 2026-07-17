import type { User } from '../../app/schemas/User.js';
import { findBy } from '../../app/types/findBy.type.js';

export interface ForUsersRepo {
	findOne(criteria: Partial<findBy>): Promise<User | null>;
	findBy(criteria: Partial<findBy>): Promise<User[]>;
	save(user: User): Promise<User>;
	saveEditUser(user: User): Promise<User>;
	find(limit?: number, offset?: number): Promise<[User[], number]>;
}
