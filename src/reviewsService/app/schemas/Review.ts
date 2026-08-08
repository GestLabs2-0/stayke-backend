import { z } from 'zod';

export const ReviewSchema = z.object({
	id: z.number().int().positive().optional(),
	bookingPubkey: z.string().length(44),
	authorPubkey: z.string().length(44),
	score: z.number().int().min(1).max(5),
	comment: z.string(),
	role: z.enum(['host', 'guest']),
	hashedValue: z.string().length(64),
});

export type Review = z.infer<typeof ReviewSchema>;
