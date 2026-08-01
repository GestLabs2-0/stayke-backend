import { address } from '@solana/kit';
import { z } from 'zod';

import { ERROR_MESSAGES } from './validationMessages.js';

export const zodSolanaAddress = (field: string, maxMessage: string) =>
	z
		.string()
		.max(44, maxMessage)
		.refine(
			val => {
				try {
					address(val);
					return true;
				} catch {
					return false;
				}
			},
			{ message: `${field}: ${ERROR_MESSAGES.SOLANA_ADDRESS_INVALID}` },
		);
