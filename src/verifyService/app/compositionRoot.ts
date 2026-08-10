import type { ForDiditClient } from '@/src/shared/didit/didit.interface.js';
import type { ForIdentityOps } from '@/src/shared/solana/solana.interface.js';
import type { ForUsersRepo } from '@/src/usersService/ports/drivens/ForUsersRepo.js';
import { VerifyCore } from './verifyCore.js';

export function compose(
	solana: ForIdentityOps,
	didit: ForDiditClient,
	repo: ForUsersRepo,
): VerifyCore {
	return new VerifyCore(solana, didit, repo);
}
