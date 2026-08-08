import { address } from '@solana/kit';
import { z } from 'zod';

export const CreateReviewSchema = z.object({
	bookingPubkey: z
		.string()
		.max(44, 'La dirección Solana debe tener máximo 44 caracteres')
		.refine(
			val => {
				try {
					address(val);
					return true;
				} catch {
					return false;
				}
			},
			{ message: 'La dirección Solana no es válida' },
		),
	authorPubkey: z
		.string()
		.max(44, 'La dirección Solana debe tener máximo 44 caracteres')
		.refine(
			val => {
				try {
					address(val);
					return true;
				} catch {
					return false;
				}
			},
			{ message: 'La dirección Solana no es válida' },
		),
	score: z.number().int().min(1).max(5),
	comment: z.string().min(1),
});

export type CreateReviewDto = z.infer<typeof CreateReviewSchema>;
