import { address } from '@solana/kit';
import { z } from 'zod';

import { ERROR_MESSAGES } from '@/src/shared/zodCustom/validationMessages.js';

export const NonceRequestSchema = z.object({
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
});

export type NonceRequest = z.infer<typeof NonceRequestSchema>;
