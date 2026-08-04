import { UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import type { Address } from '@solana/kit';

import type { ForNonceStore } from '@/shared/redis/redis.interface.js';
import type { ForSignatureVerifier } from '@/shared/solana/solana.interface.js';
import type { UserProfile } from '@/src/types/auth.types.js';
import type { ForUsersRepo } from '@/src/usersService/ports/drivens/ForUsersRepo.js';
import type { ForManagingAuth } from '../ports/drivers/ForManagingAuth.js';
import type { AuthTokens } from './schemas/AuthTokens.js';
import type { NonceResponse } from './schemas/NonceResponse.js';

const MESSAGE_BASE = 'Stayke Auth - Nonce: ';
const NONCE_TTL_MS = 5 * 60 * 1000;

export class AuthCore implements ForManagingAuth {
	constructor(
		private readonly nonceStore: ForNonceStore,
		private readonly signatureVerifier: ForSignatureVerifier,
		private readonly usersRepo: ForUsersRepo,
		private readonly jwtService: JwtService,
	) {}

	async getNonce(address: string): Promise<NonceResponse> {
		const nonce = await this.nonceStore.getOrCreateNonce(address);
		const message = `${MESSAGE_BASE}${nonce}`;
		const expiresAt = new Date(Date.now() + NONCE_TTL_MS).toISOString();

		return { message, expiresAt };
	}

	async login(address: string, signature: string): Promise<AuthTokens> {
		const stored = await this.nonceStore.getNonce(address);

		if (!stored) {
			throw new UnauthorizedException('Invalid or expired nonce');
		}

		const nonce = Number(stored);
		const valid = await this.signatureVerifier.verifySignatureLogin(
			address as Address,
			nonce,
			MESSAGE_BASE,
			signature,
		);

		if (!valid) {
			throw new UnauthorizedException('Invalid signature');
		}

		const user = await this.usersRepo.findOne({ owner: address });

		if (!user) {
			throw new UnauthorizedException('User not registered');
		}

		const accessToken = this.jwtService.sign({ address });
		const refreshToken = this.jwtService.sign({ address }, { expiresIn: '7d' });

		return { accessToken, refreshToken };
	}

	async me(address: string): Promise<UserProfile> {
		const user = await this.usersRepo.findOne({ owner: address });

		if (!user) {
			throw new UnauthorizedException('User not found');
		}

		return {
			owner: user.owner,
			name: user.name,
			lastName: user.lastName,
			email: user.email,
			isVerified: user.isVerified,
		};
	}
}
