import { UserRepo } from '../adapters/drivens/UsersRepo.js';
import { UsersCore } from './usersCore.js';

export function compose(repo: UserRepo) {
	return new UsersCore(repo);
}
