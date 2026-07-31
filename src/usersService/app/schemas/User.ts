import { z } from 'zod';

import { ERROR_MESSAGES } from '@/src/shared/zodCustom/validationMessages.js';
import { zodSolanaAddress } from '@/src/shared/zodCustom/zodSolanaAddress.js';
import { DIDIT_SESSION_STATUSES } from '@/src/types/didit.types.js';

export const UserSchema = z.object({
	// TODO: add validation for solana address
	owner: zodSolanaAddress(ERROR_MESSAGES.SOLANA_ADDRESS_MAX_LENGTH),
	identity: zodSolanaAddress(ERROR_MESSAGES.IDENTITY_MAX_LENGTH).nullable(),
	reputation: zodSolanaAddress(ERROR_MESSAGES.REPUTATION_MAX_LENGTH),
	deposited: z.number().min(0, ERROR_MESSAGES.DEPOSITED_NOT_NEGATIVE).default(0),
	lending: z.number().min(0, ERROR_MESSAGES.LENDING_NOT_NEGATIVE).default(0),
	staked: z.number().min(0, ERROR_MESSAGES.STAKED_NOT_NEGATIVE).default(0),
	isVerified: z.boolean(),
	diditSessionStatus: z.enum(DIDIT_SESSION_STATUSES).default('Not Started'),
	listings: z
		.number()
		.int(ERROR_MESSAGES.LISTINGS_INT)
		.min(0, ERROR_MESSAGES.LISTINGS_NOT_NEGATIVE)
		.max(65_535, ERROR_MESSAGES.LISTINGS_MAX)
		.nullable(),
	activeStay: zodSolanaAddress(ERROR_MESSAGES.ACTIVE_STAY_MAX_LENGTH).nullable(),
	name: z.string().max(30, ERROR_MESSAGES.NAME_MAX_LENGTH),
	lastName: z.string().max(30, ERROR_MESSAGES.LAST_NAME_MAX_LENGTH),
	dateOfBirth: z.string().date(ERROR_MESSAGES.DATE_OF_BIRTH_INVALID),
	email: z.email(ERROR_MESSAGES.EMAIL_INVALID).optional(),
	userProfile: zodSolanaAddress(ERROR_MESSAGES.USER_PROFILE_MAX_LENGTH),
});

export type User = z.infer<typeof UserSchema>;
