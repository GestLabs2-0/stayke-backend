import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { BookingsRepo } from './adapters/drivens/BookingsRepo.js';
import { BookingsController } from './adapters/drivers/bookings.controller.js';
import { compose } from './app/compositionRoot.js';
import { Booking as BookingEntity } from './entities/bookings.entity.js';
import { FOR_MANAGING_BOOKINGS } from './tokens.js';
import { BookingStatusSyncWorker } from './workers/BookingStatusSync.worker.js';
import { BookingSyncWorker } from './workers/BookingSync.worker.js';

@Module({
	imports: [TypeOrmModule.forFeature([BookingEntity])],
	controllers: [BookingsController],
	providers: [
		BookingsRepo,
		BookingSyncWorker,
		BookingStatusSyncWorker,
		{
			provide: FOR_MANAGING_BOOKINGS,
			inject: [BookingsRepo],
			useFactory: (repo: BookingsRepo) => compose(repo),
		},
	],
})
export class BookingsModule {}
