import type { findBy } from '@/src/types/findBy.types.js';
import type { User } from '../../app/schemas/User.js';

export interface ForUsersRepo {
	findOne(criteria: Partial<findBy>): Promise<User | null>;
	findBy(criteria: Partial<findBy>): Promise<User[]>;
	save(user: User): Promise<User>;
	saveEditUser(user: User): Promise<User>;
	find(limit?: number, offset?: number): Promise<[User[], number]>;
}
