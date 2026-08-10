import { address } from '@solana/kit';
import { z } from 'zod';

import { ERROR_MESSAGES } from '@/src/shared/zodCustom/validationMessages.js';

export const NonceSchema = z.object({
	address: z
		.string()
		.max(44, ERROR_MESSAGES.SOLANA_ADDRESS_MAX_LENGTH)
		.refine(
			val => {
				try {
					address(val);
					return true;
				} catch {
					return false;
				}
			},
			{ message: ERROR_MESSAGES.SOLANA_ADDRESS_INVALID },
		)
		.describe('Dirección Solana del usuario'),
	nonce: z
		.string()
		.max(64, ERROR_MESSAGES.NONCE_MAX_LENGTH)
		.describe('Valor aleatorio de un solo uso'),
	expiresAt: z.preprocess(
		val => (val instanceof Date ? val.toISOString() : val),
		z.iso.date('Fecha y hora de expiración del nonce'),
	),
	used: z.boolean().default(false).describe('Indica si el nonce ya fue consumido'),
});

export type Nonce = z.infer<typeof NonceSchema>;
