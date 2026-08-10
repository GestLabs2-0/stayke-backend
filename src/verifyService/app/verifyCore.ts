import { BadRequestException, NotFoundException } from '@nestjs/common';

import type { ForDiditClient } from '@/src/shared/didit/didit.interface.js';
import type { ForIdentityOps } from '@/src/shared/solana/solana.interface.js';
import type { VerificationDoc } from '@/src/types/verification.types.js';
import { User } from '@/src/usersService/app/schemas/User.js';
import type { ForUsersRepo } from '@/src/usersService/ports/drivens/ForUsersRepo.js';
import type { ForManagingVerification } from '../ports/drivers/ForManagingVerification.js';
import type { VerificationSession } from './schemas/VerificationSession.js';
import type { VerifyProgress } from './schemas/VerifyProgress.js';

export class VerifyCore implements ForManagingVerification {
	constructor(
		private readonly solana: ForIdentityOps,
		private readonly didit: ForDiditClient,
		private readonly repo: ForUsersRepo,
	) {}

	async startVerification(user: User): Promise<VerificationSession> {
		const session = await this.didit.createSession({
			workflow_id: 'stayke-v1.0',
			vendor_data: user.owner,
			expected_details: {
				first_name: user.name,
				last_name: user.lastName,
				date_of_birth: user.dateOfBirth,
			},
		});

		await this.repo.save({
			...user,
			diditSessionStatus: session.status,
		});

		return {
			sessionId: session.session_id,
			url: session.url,
			status: session.status,
		};
	}

	async processWebhook(
		sessionId: string,
		vendorData: string,
		doc: VerificationDoc,
	): Promise<VerifyProgress> {
		const session = await this.didit.getSessionStatus(sessionId);

		if (session.status !== 'Approved') {
			if (vendorData) {
				const existingUser = await this.repo.findOne({ owner: vendorData });
				if (existingUser) {
					await this.repo.save({
						...existingUser,
						diditSessionStatus: session.status,
					});
				}
			}

			return { isVerified: false, identity: null };
		}

		if (!vendorData) {
			throw new BadRequestException('Missing vendor_data in webhook');
		}

		const { id, identityPda } = await this.solana.createIdentity({
			country: doc.country,
			docType: doc.docType,
			docNumber: doc.docNumber,
		});

		await this.solana.linkIdentity({
			id,
			authority: vendorData,
		});

		const user = await this.repo.findOne({ owner: vendorData });
		if (!user) {
			throw new NotFoundException(`User with owner ${vendorData} not found`);
		}

		await this.repo.save({
			...user,
			identity: identityPda,
			isVerified: true,
			diditSessionStatus: session.status,
		});

		return {
			isVerified: true,
			identity: identityPda,
		};
	}
}
