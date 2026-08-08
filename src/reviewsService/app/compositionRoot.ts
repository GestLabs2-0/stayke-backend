import type { Repository } from 'typeorm';

import type { Booking as BookingEntity } from '@/src/bookingsService/entities/bookings.entity.js';
import type { ForReviewsRepo } from '../ports/drivens/ForReviewsRepo.js';
import { ReviewsCore } from './reviewsCore.js';

export function compose(
	repo: ForReviewsRepo,
	bookingRepo: Repository<BookingEntity>,
): ReviewsCore {
	return new ReviewsCore(repo, bookingRepo);
}
