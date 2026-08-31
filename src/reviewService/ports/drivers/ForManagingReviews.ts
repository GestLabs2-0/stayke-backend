import type { CreateReviewType } from '../../app/schemas/CreateReview.js';
import type { Review, ReviewWithRelations } from '../../app/schemas/Review.js';
import type { ReviewFilters } from '../../app/schemas/ReviewFilters.js';

export interface ForManagingReviews {
	createReview(data: CreateReviewType): Promise<Review>;
	listReviews(
		filters: ReviewFilters,
		limit?: number,
		offset?: number,
	): Promise<[ReviewWithRelations[], number]>;
}
