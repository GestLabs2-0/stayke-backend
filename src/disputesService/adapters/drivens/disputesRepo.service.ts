import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { DisputeParty } from '@GestLabs2-0/stayke-disputes';
import {
	type DisputesFilter,
	type DisputeType,
	type DisputeUpsert,
} from '../../app/schemas/disputes.schemas.js';
import { Disputes } from '../../entities/disputes.entity.js';
import type { ForDisputesRepo } from '../../ports/drivens/ForDisputesRepo.js';

@Injectable()
export class DisputesRepo implements ForDisputesRepo {
	constructor(
		@InjectRepository(Disputes)
		private readonly repo: Repository<Disputes>,
	) {}

	async getDispute(disputePda: string): Promise<DisputeType | null> {
		const dispute = await this.repo.findOne({
			where: { disputePda },
			relations: ['booking'],
		});
		return dispute === null ? null : toDisputeType(dispute);
	}

	getDisputes(filters: DisputesFilter): Promise<[DisputeType[], number]> {
		const qb = this.repo
			.createQueryBuilder('d')
			.leftJoinAndSelect('d.booking', 'b')
			.select([
				'd.disputePda',
				'd.bookingPda',
				'd.state',
				'd.openedBy',
				'd.openedAt',
				'd.openedAtDate',
				'd.judgement',
				'd.severity',
				'b.idPda',
				'b.property_pda',
				'b.guest_profile_pda',
				'b.host_profile_pda',
				'b.escrow',
				'b.totalPrice',
				'b.checkIn',
				'b.checkOut',
				'b.status',
				'b.resellable',
			])
			.take(filters.limit)
			.skip(filters.offset)
			.orderBy('d.opened_at', 'DESC');

		if (filters.severity !== undefined) {
			qb.andWhere('d.severity = :severity', { severity: filters.severity });
		}

		if (filters.state !== undefined) {
			qb.andWhere('d.state = :state', { state: filters.state });
		}

		if (filters.judgement !== undefined) {
			qb.andWhere('d.judgement = :judgement', { judgement: filters.judgement });
		}

		if (filters.initiatedAtDate !== undefined) {
			qb.andWhere('d.opened_at_date > :initiatedAtDate', {
				initiatedAtDate: filters.initiatedAtDate,
			});
		}

		if (filters.initiator !== undefined || filters.accused !== undefined) {
			const guestBranch = ['d.opened_by = :guestParty'];
			const hostBranch = ['d.opened_by = :hostParty'];
			const params: {
				guestParty: DisputeParty;
				hostParty: DisputeParty;
				initiator?: string;
				accused?: string;
			} = {
				guestParty: DisputeParty.Guest,
				hostParty: DisputeParty.Host,
			};

			if (filters.initiator !== undefined) {
				guestBranch.push('b.guest_profile_pda = :initiator');
				hostBranch.push('b.host_profile_pda = :initiator');
				params.initiator = filters.initiator;
			}

			if (filters.accused !== undefined) {
				guestBranch.push('b.host_profile_pda = :accused');
				hostBranch.push('b.guest_profile_pda = :accused');
				params.accused = filters.accused;
			}

			qb.andWhere(
				`(${guestBranch.join(' AND ')} OR ${hostBranch.join(' AND ')})`,
				params,
			);
		}

		return qb
			.getManyAndCount()
			.then(([disputes, total]) => [disputes.map(toDisputeType), total]);
	}

	async upsertOnChain(dispute: DisputeUpsert): Promise<void> {
		await this.repo.upsert(
			{
				disputePda: dispute.disputePda,
				bookingPda: dispute.bookingPda,
				openedBy: dispute.openedBy,
				openedAt: dispute.openedAt,
				openedAtDate: dispute.openedAtDate,
				judgement: dispute.judgement,
				severity: dispute.severity,
			},
			{
				conflictPaths: ['disputePda'],
				skipUpdateIfNoValuesChanged: true,
			},
		);
	}
}

function toDisputeType(dispute: Disputes): DisputeType {
	return {
		disputePda: dispute.disputePda,
		bookingPda: dispute.bookingPda,
		booking: dispute.booking,
		openedBy: dispute.openedBy,
		openedAt: dispute.openedAt,
		openedAtDate: toIsoString(dispute.openedAtDate),
		judgement: dispute.judgement,
		state: dispute.state,
		severity: dispute.severity,
	};
}

function toIsoString(value: Date): string {
	return value instanceof Date ? value.toISOString() : new Date(value).toISOString();
}
