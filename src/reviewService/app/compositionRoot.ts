import type { ForRepoReviews } from '../ports/drivens/ForRepoReviews.js';
import { ReviewsCore } from './reviewsCore.js';

export function compose(repo: ForRepoReviews): ReviewsCore {
	return new ReviewsCore(repo);
}
