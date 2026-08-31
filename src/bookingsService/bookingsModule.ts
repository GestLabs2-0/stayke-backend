import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { LoggerService } from '../shared/logger/logger.service.js';
import { SolanaService } from '../shared/solana/solana.service.js';
import { BookingsRepo } from './adapters/drivens/BookingsRepo.js';
import { BookingsController } from './adapters/drivers/bookings.controller.js';
import { compose } from './app/compositionRoot.js';
import { Booking as BookingEntity } from './entities/bookings.entity.js';
import {
	BOOKING_STATUS_WORKER,
	BOOKING_SYNC_WORKER,
	FOR_MANAGING_BOOKINGS,
} from './tokens.js';
import { BookingStatusSyncWorker } from './workers/BookingStatusSync.worker.js';
import { BookingSyncWorker } from './workers/BookingSync.worker.js';

@Module({
	imports: [TypeOrmModule.forFeature([BookingEntity])],
	controllers: [BookingsController],
	providers: [
		BookingsRepo,
		{
			provide: BOOKING_STATUS_WORKER,
			inject: [SolanaService, BookingsRepo, LoggerService],
			useFactory: (solana: SolanaService, repo: BookingsRepo, logger: LoggerService) =>
				new BookingStatusSyncWorker(solana, repo, logger),
		},
		{
			provide: BOOKING_SYNC_WORKER,
			inject: [SolanaService, BookingsRepo, LoggerService],
			useFactory: (solana: SolanaService, repo: BookingsRepo, logger: LoggerService) =>
				new BookingSyncWorker(solana, repo, logger),
		},
		{
			provide: FOR_MANAGING_BOOKINGS,
			inject: [BookingsRepo],
			useFactory: (repo: BookingsRepo) => compose(repo),
		},
	],
})
export class BookingsModule {}
