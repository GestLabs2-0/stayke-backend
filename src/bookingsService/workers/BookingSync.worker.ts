import { Injectable, type OnModuleDestroy, type OnModuleInit } from '@nestjs/common';

import { findEscrowTokenAccountPda } from '@GestLabs2-0/stayke-escrow';
import { RetryBackoff } from '@/src/shared/libs/retrybackoff.js';
import { LoggerService } from '@/src/shared/logger/logger.service.js';
import { ForBookingSubscriber } from '@/src/shared/solana/solana.interface.js';
import type { OnChainBookingDates } from '@/src/types/bookings.types.js';
import { BookingsRepo } from '../adapters/drivens/BookingsRepo.js';

/**
 * Convierte un timestamp unix (segundos) al Date UTC del día calendario
 * correspondiente, a las 12:00 UTC para evitar corrimientos de día por
 * timezone de la sesión de PostgreSQL.
 */
export function unixSecondsToUtcDate(unixSeconds: number): Date {
	const date = new Date(unixSeconds * 1000);
	return new Date(
		Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate(), 12),
	);
}

@Injectable()
export class BookingSyncWorker implements OnModuleInit, OnModuleDestroy {
	private readonly logger: ReturnType<LoggerService['createLogger']>;
	private abortController = new AbortController();
	private backoff = new RetryBackoff(10, 2000);

	constructor(
		private readonly solana: ForBookingSubscriber,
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
			const worker = async () => {
				for await (const { address, data } of this.solana.subscribeToBookingChanges(
					this.abortController.signal,
				)) {
					try {
						const dates: OnChainBookingDates = {
							checkInDate: unixSecondsToUtcDate(Number(data.checkIn)),
							checkOutDate: unixSecondsToUtcDate(Number(data.checkOut)),
						};
						const [escrow] = await findEscrowTokenAccountPda({
							booking: address,
						});
						await this.repo.upsertFromOnChain(address, data, dates, escrow);
						this.logger.debug(`Synced booking ${address}`);
					} catch (error) {
						const message =
							error instanceof Error ? error.message : JSON.stringify(error);
						this.logger.error(`Failed to upsert booking ${address}: ${message}`);
					}
				}
			};

			await this.backoff.retryWithBackoff(
				worker,
				'Booking sync worker',
				this.abortController.signal,
			);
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
