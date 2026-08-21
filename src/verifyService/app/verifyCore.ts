import {
	BadRequestException,
	InternalServerErrorException,
	Logger,
	NotFoundException,
} from '@nestjs/common';

import type { ForDiditClient } from '@/src/shared/didit/didit.interface.js';
import type { ForIdentityOps } from '@/src/shared/solana/solana.interface.js';
import type { DiditSessionStatus } from '@/src/types/didit.types.js';
import type { VerificationDoc } from '@/src/types/verification.types.js';
import { User } from '@/src/usersService/app/schemas/User.js';
import type { ForUsersRepo } from '@/src/usersService/ports/drivens/ForUsersRepo.js';
import type { ForManagingVerification } from '../ports/drivers/ForManagingVerification.js';
import type { VerificationSession } from './schemas/VerificationSession.js';

export class VerifyCore implements ForManagingVerification {
	private readonly logger = new Logger(VerifyCore.name);

	constructor(
		private readonly solana: ForIdentityOps,
		private readonly didit: ForDiditClient,
		private readonly repo: ForUsersRepo,
	) {}

	async startVerification(user: User): Promise<VerificationSession> {
		const session = await this.didit.createSession({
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
		vendorData: string | null,
		status: string,
		doc: VerificationDoc,
	): Promise<void> {
		const sessionStatus = status as DiditSessionStatus;

		if (!vendorData) {
			throw new BadRequestException('Missing vendor_data in webhook');
		}

		const existingUser = await this.repo.findOne({ owner: vendorData });
		if (!existingUser) {
			throw new NotFoundException('User not found');
		}

		await this.repo.save({
			...existingUser,
			diditSessionStatus: sessionStatus,
		});

		if (sessionStatus !== 'Approved') {
			return;
		}

		await this.createOnChainIdentity(sessionId, vendorData, doc);
	}

	private async createOnChainIdentity(
		sessionId: string,
		vendorData: string,
		doc: VerificationDoc,
	): Promise<void> {
		const existingUser = await this.repo.findOne({ owner: vendorData });
		if (!existingUser) {
			throw new NotFoundException(`User with owner ${vendorData} not found`);
		}

		// The identity already exists in the database: nothing to create or link.
		// Just keep the user verified/approved so repeated webhooks stay idempotent.
		if (existingUser.identity) {
			this.logger.log(
				`Identity ${existingUser.identity} already exists for ${vendorData}; skipping creation`,
			);
			await this.repo.save({
				...existingUser,
				isVerified: true,
				diditSessionStatus: 'Approved',
			});
			return;
		}

		let identityPda: string | undefined;

		try {
			const result = await this.solana.createIdentity({
				country: doc.country,
				docType: doc.docType,
				docNumber: doc.docNumber,
			});

			identityPda = result.identityPda;

			await this.solana.linkIdentity({
				id: result.id,
				authority: vendorData,
			});
		} catch (error) {
			const errorMessage = error instanceof Error ? error.message : 'Unknown error';

			this.logger.error(
				`Solana transaction failed for session ${sessionId}, vendor ${vendorData}: ${errorMessage}`,
			);

			await this.didit.addSessionReview(
				sessionId,
				`Blockchain identity creation failed: ${errorMessage}. Manual review required.`,
				'In Review',
			);

			throw new InternalServerErrorException(
				`Failed to create on-chain identity: ${errorMessage}`,
			);
		}

		await this.repo.save({
			...existingUser,
			identity: identityPda,
			isVerified: true,
			diditSessionStatus: 'Approved',
		});
	}
}
