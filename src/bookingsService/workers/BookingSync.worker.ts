import { Injectable, type OnModuleDestroy, type OnModuleInit } from '@nestjs/common';

import { LoggerService } from '@/src/shared/logger/logger.service.js';
import { SolanaService } from '@/src/shared/solana/solana.service.js';
import { BookingsRepo } from '../adapters/drivens/BookingsRepo.js';

@Injectable()
export class BookingSyncWorker implements OnModuleInit, OnModuleDestroy {
	private readonly logger: ReturnType<LoggerService['createLogger']>;
	private abortController = new AbortController();

	constructor(
		private readonly solana: SolanaService,
		private readonly repo: BookingsRepo,
		loggerService: LoggerService,
	) {
		this.logger = loggerService.createLogger(BookingSyncWorker.name);
	}

	onModuleInit(): void {
		this.logger.log('Starting booking sync worker');

		this.abortController = new AbortController();

		// Fire-and-forget: el worker corre en background mientras la app esté viva
		void this.run();
	}

	onModuleDestroy(): void {
		this.logger.log('Stopping booking sync worker');
		this.abortController.abort();
	}

	private async run(): Promise<void> {
		try {
			for await (const { address, data } of this.solana.subscribeToBookingChanges(
				this.abortController.signal,
			)) {
				try {
					await this.repo.upsertFromOnChain(address, data);
					this.logger.debug(`Synced booking ${address}`);
				} catch (error) {
					const message = error instanceof Error ? error.message : JSON.stringify(error);
					this.logger.error(`Failed to upsert booking ${address}: ${message}`);
				}
			}
		} catch (error) {
			if (this.abortController.signal.aborted) {
				this.logger.log('Booking sync worker aborted');
				return;
			}

			const message = error instanceof Error ? error.message : JSON.stringify(error);
			this.logger.error(`Booking sync worker crashed: ${message}`);
		}
	}
}
