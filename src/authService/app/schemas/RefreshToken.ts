import { address } from '@solana/kit';
import { z } from 'zod';

import { ERROR_MESSAGES } from '@/src/shared/zodCustom/validationMessages.js';

// TODO: chequear la utilidad de este schema en los proximos PRs

export const RefreshTokenSchema = z.object({
	token: z
		.string()
		.max(256, ERROR_MESSAGES.REFRESH_TOKEN_256_MAX_LENGTH)
		.describe('Valor único del refresh token'),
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
		.describe('Dirección Solana del usuario propietario'),
	expiresAt: z.preprocess(
		val => (val instanceof Date ? val.toISOString() : val),
		z.iso.date('Fecha y hora de expiración del token'),
	),
	revoked: z.boolean().default(false).describe('Indica si el token fue revocado'),
	createdAt: z.preprocess(
		val => (val instanceof Date ? val.toISOString() : val),
		z.iso.date('Fecha y hora de creación del token'),
	),
});

export type RefreshToken = z.infer<typeof RefreshTokenSchema>;
