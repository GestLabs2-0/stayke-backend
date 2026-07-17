import { address } from '@solana/kit';
import { z } from 'zod';

export const NonceRequestSchema = z.object({
	address: z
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
});

export type NonceRequest = z.infer<typeof NonceRequestSchema>;
