import { address, isSignature } from '@solana/kit';
import { z } from 'zod';

import { ERROR_MESSAGES } from '@/src/shared/zodCustom/validationMessages.js';

export const LoginRequestSchema = z.object({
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
		),
	signature: z
		.string()
		.min(1, ERROR_MESSAGES.SIGNATURE_REQUIRED)
		.refine(
			signature => {
				if (isSignature(signature)) {
					return true;
				} else {
					return false;
				}
			},
			{ message: ERROR_MESSAGES.SIGNATURE_INVALID },
		),
});

export type LoginRequest = z.infer<typeof LoginRequestSchema>;
