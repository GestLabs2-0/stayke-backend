import { address } from '@solana/kit';
import { z } from 'zod';

export const NonceSchema = z.object({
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
		)
		.describe('Dirección Solana del usuario'),
	nonce: z
		.string()
		.max(64, 'El nonce debe tener máximo 64 caracteres')
		.describe('Valor aleatorio de un solo uso'),
	expiresAt: z.string().datetime().describe('Fecha y hora de expiración del nonce'),
	used: z.boolean().default(false).describe('Indica si el nonce ya fue consumido'),
});

export type Nonce = z.infer<typeof NonceSchema>;
