import type { ForRepoReviews } from '../ports/drivens/ForRepoReviews.js';
import type { ForManagingReviews } from '../ports/drivers/ForManagingReviews.js';
import type { CreateReviewType } from './schemas/CreateReview.js';
import type { Review, ReviewWithRelations } from './schemas/Review.js';
import type { ReviewFilters } from './schemas/ReviewFilters.js';

export class ReviewsCore implements ForManagingReviews {
	constructor(private readonly repo: ForRepoReviews) {}

	createReview(data: CreateReviewType): Promise<Review> {
		return this.repo.create(data);
	}

	listReviews(
		filters: ReviewFilters,
		limit?: number,
		offset?: number,
	): Promise<[ReviewWithRelations[], number]> {
		return this.repo.list(filters, limit, offset);
	}
}
