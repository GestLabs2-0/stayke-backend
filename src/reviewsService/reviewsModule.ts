import { Module } from '@nestjs/common';
import { getRepositoryToken, TypeOrmModule } from '@nestjs/typeorm';

import { Booking as BookingEntity } from '@/src/bookingsService/entities/bookings.entity.js';
import { ReviewsRepo } from './adapters/drivens/ReviewsRepo.js';
import { ReviewsController } from './adapters/drivers/ReviewsController.js';
import { compose } from './app/compositionRoot.js';
import { Review as ReviewEntity } from './entities/review.entity.js';
import { FOR_MANAGING_REVIEWS } from './tokens.js';

@Module({
	imports: [TypeOrmModule.forFeature([ReviewEntity, BookingEntity])],
	controllers: [ReviewsController],
	providers: [
		ReviewsRepo,
		{
			provide: FOR_MANAGING_REVIEWS,
			inject: [ReviewsRepo, getRepositoryToken(BookingEntity)],
			useFactory: (repo: ReviewsRepo, bookingRepo) => compose(repo, bookingRepo),
		},
	],
})
export class ReviewsModule {}
