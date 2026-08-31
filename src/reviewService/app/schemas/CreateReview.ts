import { z } from 'zod';

import { zodSolanaAddress } from '@/src/shared/zodCustom/zodSolanaAddress.js';
import { REVIEW_ERRORS } from './reviewValidationErrors.js';

export const CreateReviewSchema = z.object({
	userPda: zodSolanaAddress('userPda', REVIEW_ERRORS.userPda.max),
	bookingPda: zodSolanaAddress('bookingPda', REVIEW_ERRORS.bookingPda.max),
	propertyPda: zodSolanaAddress('propertyPda', REVIEW_ERRORS.propertyPda.max),
	reviewerPda: zodSolanaAddress('reviewerPda', REVIEW_ERRORS.reviewerPda.max),
	isHostReview: z.boolean(REVIEW_ERRORS.isHostReview.notBoolean),
	score: z
		.number(REVIEW_ERRORS.score.notNumber)
		.int(REVIEW_ERRORS.score.int)
		.min(1, REVIEW_ERRORS.score.min)
		.max(5, REVIEW_ERRORS.score.max),
	comment: z.string(REVIEW_ERRORS.comment.notString).max(1000, REVIEW_ERRORS.comment.max),
});

export type CreateReviewType = z.infer<typeof CreateReviewSchema>;
