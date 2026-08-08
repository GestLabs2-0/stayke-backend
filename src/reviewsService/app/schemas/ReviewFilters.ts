import { address } from '@solana/kit';
import { z } from 'zod';

export const ReviewFiltersSchema = z.object({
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
		)
		.optional(),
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
		)
		.optional(),
	role: z.enum(['host', 'guest']).optional(),
	limit: z.number().int().min(1).max(100).optional().default(10),
	offset: z.number().int().min(0).optional().default(0),
});

export type ReviewFilters = z.infer<typeof ReviewFiltersSchema>;
