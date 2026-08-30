import { Injectable, type OnModuleDestroy, type OnModuleInit } from '@nestjs/common';

import { RetryBackoff } from '@/src/shared/libs/retrybackoff.js';
import { LoggerService } from '@/src/shared/logger/logger.service.js';
import { ForBookingStatusEventSubscriber } from '@/src/shared/solana/solana.interface.js';
import { BookingsRepo } from '../adapters/drivens/BookingsRepo.js';

@Injectable()
export class BookingStatusSyncWorker implements OnModuleInit, OnModuleDestroy {
	private readonly logger: ReturnType<LoggerService['createLogger']>;
	private abortController = new AbortController();
	private backoff = new RetryBackoff(10, 2000);

	constructor(
		private readonly solana: ForBookingStatusEventSubscriber,
		private readonly repo: BookingsRepo,
		loggerService: LoggerService,
	) {
		this.logger = loggerService.createLogger(BookingStatusSyncWorker.name);
	}

	onModuleInit(): void {
		this.logger.log('Starting booking status sync worker');

		this.abortController = new AbortController();

		// Fire-and-forget: el worker corre en background mientras la app esté viva
		void this.run();
	}

	onModuleDestroy(): void {
		this.logger.log('Stopping booking status sync worker');
		this.abortController.abort();
	}

	private async run(): Promise<void> {
		try {
			const worker = async () => {
				for await (const {
					booking,
					status,
				} of this.solana.subscribeToBookingStatusEvents(this.abortController.signal)) {
					try {
						await this.repo.updateStatus(booking, status);
						this.logger.debug(`Updated status for booking ${booking} to ${status}`);
					} catch (error) {
						const message =
							error instanceof Error ? error.message : JSON.stringify(error);
						this.logger.error(
							`Failed to update status for booking ${booking}: ${message}`,
						);
					}
				}
			};

			await this.backoff.retryWithBackoff(
				worker,
				'Booking status sync worker',
				this.abortController.signal,
			);
		} catch (error) {
			if (this.abortController.signal.aborted) {
				this.logger.log('Booking status sync worker aborted');
				return;
			}

			const message = error instanceof Error ? error.message : JSON.stringify(error);
			this.logger.error(`Booking status sync worker crashed: ${message}`);
		}
	}
}
