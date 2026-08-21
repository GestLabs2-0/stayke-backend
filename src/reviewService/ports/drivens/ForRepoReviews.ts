import type { Review, ReviewWithRelations } from '../../app/schemas/Review.js';
import type { ReviewFilters } from '../../app/schemas/ReviewFilters.js';

export interface ForRepoReviews {
	create(review: Review): Promise<Review>;
	list(
		filters: ReviewFilters,
		limit?: number,
		offset?: number,
	): Promise<[ReviewWithRelations[], number]>;
}
