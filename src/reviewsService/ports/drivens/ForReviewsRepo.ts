import type { Review } from '../../app/schemas/Review.js';
import type { ReviewFilters } from '../../app/schemas/ReviewFilters.js';

export interface ForReviewsRepo {
	save(data: Review): Promise<Review>;
	findReviews(filters: ReviewFilters): Promise<[Review[], number]>;
	findOneReview(id: number): Promise<Review | null>;
	findOne(criteria: Partial<Review>): Promise<Review | null>;
}
