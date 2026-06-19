import { UserRepo } from '../adapters/drivens/UsersRepo.js';
import { UserController } from '../adapters/drivers/UserController.js';
import { UsersCore } from './usersCore.js';

export function compose(repo: UserRepo) {
	const usersCore = new UsersCore(repo);
	const controller = new UserController(usersCore);
	return { controller, usersCore };
}
