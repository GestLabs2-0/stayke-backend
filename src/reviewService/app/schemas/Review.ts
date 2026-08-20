import { z } from 'zod';

import { BookingStatus } from '@GestLabs2-0/stayke-escrow';
import { zodSolanaAddress } from '@/src/shared/zodCustom/zodSolanaAddress.js';
import { REVIEW_ERRORS } from './reviewValidationErrors.js';

export const ReviewSchema = z.object({
	id: z.number().int(REVIEW_ERRORS.id.int).positive(REVIEW_ERRORS.id.positive).optional(),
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

const userProjection = z.object({
	owner: z.string(),
	name: z.string(),
	lastName: z.string(),
	userProfile: z.string(),
	reputation: z.string(),
});

const propertyProjection = z.object({
	pda: z.string(),
	title: z.string(),
	city: z.string(),
	countryCode: z.string().length(2),
});

const bookingProjection = z.object({
	idPda: z.string().length(44),
	totalPrice: z.number(),
	status: z.enum(BookingStatus),
});

export const ReviewWithRelationsSchema = ReviewSchema.extend({
	user: userProjection,
	reviewer: userProjection,
	property: propertyProjection,
	booking: bookingProjection,
});

export type Review = z.infer<typeof ReviewSchema>;
export type ReviewWithRelations = z.infer<typeof ReviewWithRelationsSchema>;
