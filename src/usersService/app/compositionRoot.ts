import type { StorageService } from '@/src/shared/storage/storage.port.js';
import { UserRepo } from '../adapters/drivens/UsersRepo.js';
import { UsersCore } from './usersCore.js';

export function compose(repo: UserRepo, storage: StorageService) {
	return new UsersCore(repo, storage);
}
