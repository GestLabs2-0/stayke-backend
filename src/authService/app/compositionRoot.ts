import { JwtService } from '@nestjs/jwt';

import type { ForNonceStore } from '@/shared/redis/redis.interface.js';
import type { ForSignatureVerifier } from '@/shared/solana/solana.interface.js';
import type { ForUsersRepo } from '@/src/usersService/ports/drivens/ForUsersRepo.js';
import { AuthCore } from './AuthCore.js';

export function compose(
	nonceStore: ForNonceStore,
	signatureVerifier: ForSignatureVerifier,
	usersRepo: ForUsersRepo,
	jwtService: JwtService,
): AuthCore {
	return new AuthCore(nonceStore, signatureVerifier, usersRepo, jwtService);
}
