import { z } from 'zod';

import { ERROR_MESSAGES } from '@/src/shared/zodCustom/validationMessages.js';
import { zodSolanaAddress } from '@/src/shared/zodCustom/zodSolanaAddress.js';

export const RegisterUserSchema = z.object({
	owner: zodSolanaAddress(ERROR_MESSAGES.SOLANA_ADDRESS_MAX_LENGTH),
	name: z.string().max(30, ERROR_MESSAGES.NAME_MAX_LENGTH),
	lastName: z.string().max(30, ERROR_MESSAGES.LAST_NAME_MAX_LENGTH),
	dateOfBirth: z.string().date(ERROR_MESSAGES.DATE_OF_BIRTH_INVALID),
	email: z.email(ERROR_MESSAGES.EMAIL_INVALID).optional(),
	identity: zodSolanaAddress(ERROR_MESSAGES.IDENTITY_MAX_LENGTH).nullable(),
	reputation: zodSolanaAddress(ERROR_MESSAGES.REPUTATION_MAX_LENGTH),
	userProfile: zodSolanaAddress(ERROR_MESSAGES.USER_PROFILE_MAX_LENGTH),
	lending: z.number().default(0),
	deposited: z.number().default(0),
	staked: z.number().default(0),
	isVerified: z.boolean().default(false),
	listings: z
		.number()
		.int(ERROR_MESSAGES.LISTINGS_INT)
		.min(0, ERROR_MESSAGES.LISTINGS_NOT_NEGATIVE)
		.max(65_535, ERROR_MESSAGES.LISTINGS_MAX)
		.default(0),
	activeStay: zodSolanaAddress(ERROR_MESSAGES.ACTIVE_STAY_MAX_LENGTH).nullable(),
});

export type RegisterUser = z.infer<typeof RegisterUserSchema>;
