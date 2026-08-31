import { Injectable, type OnModuleDestroy, type OnModuleInit } from '@nestjs/common';

import type { DisputeAccount, DisputeOutcome } from '@GestLabs2-0/stayke-disputes';
import { unixSecondsToUtcDate } from '@/src/bookingsService/workers/BookingSync.worker.js';
import { RetryBackoff } from '@/src/shared/libs/retrybackoff.js';
import { LoggerService } from '@/src/shared/logger/logger.service.js';
import type { ForDisputeSubscriber } from '@/src/shared/solana/solana.interface.js';
import { DisputesRepo } from '../adapters/drivens/disputesRepo.service.js';
import type { DisputeUpsert } from '../app/schemas/disputes.schemas.js';
import { Judgement } from '../entities/disputes.entity.js';

@Injectable()
export class DisputeSyncWorker implements OnModuleInit, OnModuleDestroy {
	private readonly logger: ReturnType<LoggerService['createLogger']>;
	private abortController = new AbortController();
	private backoff = new RetryBackoff(8, 2000);

	constructor(
		private readonly solana: ForDisputeSubscriber,
		private readonly repo: DisputesRepo,
		loggerService: LoggerService,
	) {
		this.logger = loggerService.createLogger(DisputeSyncWorker.name);
	}

	onModuleInit(): void {
		this.logger.log('Starting dispute sync worker');

		this.abortController = new AbortController();

		// Fire-and-forget: el worker corre en background mientras la app esté viva
		void this.run();
	}

	onModuleDestroy(): void {
		this.logger.log('Stopping dispute sync worker');
		this.abortController.abort();
	}

	private async run(): Promise<void> {
		try {
			const worker = async () => {
				for await (const { address, data } of this.solana.subscribeToDisputeChanges(
					this.abortController.signal,
				)) {
					try {
						await this.repo.upsertOnChain(this.mapDispute(address, data));
						this.logger.debug(`Synced dispute ${address}`);
					} catch (error) {
						const message =
							error instanceof Error ? error.message : JSON.stringify(error);
						this.logger.error(`Failed to upsert dispute ${address}: ${message}`);
					}
				}
			};
			await this.backoff.retryWithBackoff(
				worker,
				'Disputes-worker',
				this.abortController.signal,
			);
		} catch (error) {
			if (this.abortController.signal.aborted) {
				this.logger.log('Dispute sync worker aborted');
				return;
			}

			const message = error instanceof Error ? error.message : JSON.stringify(error);
			this.logger.error(`Dispute sync worker crashed: ${message}`);
		}
	}

	private mapDispute(disputePda: string, data: DisputeAccount): DisputeUpsert {
		const outcome = data.outcome;
		const judgement =
			outcome.__option === 'Some' ? JUDGEMENT_BY_KIND[outcome.value.__kind] : null;
		const severity =
			outcome.__option === 'Some' && outcome.value.__kind !== 'NoFaultFound'
				? outcome.value.severity
				: null;

		return {
			disputePda,
			bookingPda: data.booking,
			openedBy: data.openedBy,
			openedAt: Number(data.openedAt),
			openedAtDate: unixSecondsToUtcDate(Number(data.openedAt)).toISOString(),
			judgement,
			severity,
			state: data.state,
		};
	}
}

const JUDGEMENT_BY_KIND: Record<DisputeOutcome['__kind'], Judgement> = {
	GuestFavored: Judgement.GuestFavored,
	HostFavored: Judgement.HostFavored,
	NoFaultFound: Judgement.NoFaultFound,
	MaliciousClaim: Judgement.MaliciousClaim,
};
