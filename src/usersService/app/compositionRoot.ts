import type { ForIdentityOps } from '@/src/shared/solana/solana.interface.js';
import type { StorageService } from '@/src/shared/storage/storage.port.js';
import { UserRepo } from '../adapters/drivens/UsersRepo.js';
import { UsersCore } from './usersCore.js';

export function compose(repo: UserRepo, storage: StorageService, solana: ForIdentityOps) {
	return new UsersCore(repo, storage, solana);
}
