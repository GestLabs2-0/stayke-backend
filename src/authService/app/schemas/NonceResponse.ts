import { z } from 'zod';

import { ERROR_MESSAGES } from '@/src/shared/zodCustom/validationMessages.js';

export const NonceResponseSchema = z.object({
	message: z
		.string()
		.max(2048, ERROR_MESSAGES.NONCE_MESSAGE_MAX_LENGTH)
		.describe('Mensaje que el usuario debe firmar con su wallet Solana'),
	expiresAt: z.preprocess(
		val => (val instanceof Date ? val.toISOString() : val),
		z.iso.date('Fecha y hora de expiración del nonce'),
	),
});

export type NonceResponse = z.infer<typeof NonceResponseSchema>;
