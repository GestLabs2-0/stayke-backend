import { z } from 'zod';

import { zodSolanaAddress } from '@/src/shared/zodCustom/zodSolanaAddress.js';
import { REVIEW_ERRORS } from './reviewValidationErrors.js';

export const ReviewFiltersSchema = z.object({
	userPda: zodSolanaAddress('userPda', REVIEW_ERRORS.userPda.max).optional(),
	bookingPda: zodSolanaAddress('bookingPda', REVIEW_ERRORS.bookingPda.max).optional(),
	propertyPda: zodSolanaAddress('propertyPda', REVIEW_ERRORS.propertyPda.max).optional(),
	reviewerPda: zodSolanaAddress('reviewerPda', REVIEW_ERRORS.reviewerPda.max).optional(),
	score: z.coerce.number().int().min(1).max(5).optional(),
});

export type ReviewFilters = z.infer<typeof ReviewFiltersSchema>;
