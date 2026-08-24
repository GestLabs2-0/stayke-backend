import { BadRequestException, NotFoundException } from '@nestjs/common';
import { address } from '@solana/kit';

import type { ForDisputesRepo } from '../ports/drivens/ForDisputesRepo.js';
import type { ForManagingDisputes } from '../ports/drivers/ForManagingDisputes.js';
import { type DisputesFilter, type DisputeType } from './schemas/disputes.schemas.js';

export class DisputeCore implements ForManagingDisputes {
	constructor(private readonly repo: ForDisputesRepo) {}

	getDisputes(filters: DisputesFilter): Promise<[DisputeType[], number]> {
		return this.repo.getDisputes(filters);
	}

	async getDispute(disputePda: string): Promise<DisputeType> {
		this.assertValidAddress(disputePda, 'disputePda');

		const dispute = await this.repo.getDispute(disputePda);
		if (!dispute) {
			throw new NotFoundException(`Dispute with disputePda ${disputePda} not found`);
		}
		return dispute;
	}

	private assertValidAddress(value: string, field: string): void {
		try {
			address(value);
		} catch {
			throw new BadRequestException(`${field} must be a valid Solana address`);
		}
	}
}
