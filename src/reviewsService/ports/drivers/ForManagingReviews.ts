import type { CreateReviewDto } from '../../app/schemas/CreateReview.js';
import type { Review } from '../../app/schemas/Review.js';
import type { ReviewFilters } from '../../app/schemas/ReviewFilters.js';

export interface ForManagingReviews {
	createReview(data: CreateReviewDto): Promise<Review>;
	listReviews(filters: ReviewFilters): Promise<[Review[], number]>;
	getReview(id: number): Promise<Review>;
}
