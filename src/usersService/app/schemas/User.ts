import { z } from 'zod';

import { ERROR_MESSAGES } from '@/src/shared/zodCustom/validationMessages.js';
import { zodIso2Country } from '@/src/shared/zodCustom/zodIso2Country.js';
import { zodSolanaAddress } from '@/src/shared/zodCustom/zodSolanaAddress.js';
import { DIDIT_SESSION_STATUSES } from '@/src/types/didit.types.js';

export const UserSchema = z.object({
	// TODO: add validation for solana address
	owner: zodSolanaAddress('Owner', ERROR_MESSAGES.SOLANA_ADDRESS_MAX_LENGTH),
	identity: zodSolanaAddress('Identity', ERROR_MESSAGES.IDENTITY_MAX_LENGTH).nullable(),
	reputation: zodSolanaAddress('Reputation', ERROR_MESSAGES.REPUTATION_MAX_LENGTH),
	deposited: z
		.number(ERROR_MESSAGES.DEPOSITED_NOT_NUMBER)
		.min(0, ERROR_MESSAGES.DEPOSITED_NOT_NEGATIVE)
		.default(0),
	lending: z
		.number(ERROR_MESSAGES.LENDING_NOT_NUMBER)
		.min(0, ERROR_MESSAGES.LENDING_NOT_NEGATIVE)
		.default(0),
	staked: z
		.number(ERROR_MESSAGES.STAKED_NOT_NUMBER)
		.min(0, ERROR_MESSAGES.STAKED_NOT_NEGATIVE)
		.default(0),
	isVerified: z.boolean(),
	diditSessionStatus: z.enum(DIDIT_SESSION_STATUSES).default('Not Started'),
	listings: z
		.number(ERROR_MESSAGES.LISTINGS_NOT_NUMBER)
		.int(ERROR_MESSAGES.LISTINGS_INT)
		.min(0, ERROR_MESSAGES.LISTINGS_NOT_NEGATIVE)
		.max(65_535, ERROR_MESSAGES.LISTINGS_MAX)
		.default(0),
	activeStay: zodSolanaAddress(
		'Active Stay',
		ERROR_MESSAGES.ACTIVE_STAY_MAX_LENGTH,
	).nullable(),
	name: z.string(ERROR_MESSAGES.NAME_NOT_STRING).max(30, ERROR_MESSAGES.NAME_MAX_LENGTH),
	lastName: z
		.string(ERROR_MESSAGES.LAST_NAME_NOT_STRING)
		.max(30, ERROR_MESSAGES.LAST_NAME_MAX_LENGTH),
	phone: z
		.string(ERROR_MESSAGES.PHONE_NOT_STRING)
		.max(30, ERROR_MESSAGES.PHONE_MAX_LENGTH),
	address: z
		.string(ERROR_MESSAGES.ADDRESS_NOT_STRING)
		.max(500, ERROR_MESSAGES.ADDRESS_MAX_LENGTH),
	country: zodIso2Country('Country', ERROR_MESSAGES.COUNTRY_ISO2_INVALID),
	dateOfBirth: z.preprocess(
		val => (val instanceof Date ? val.toISOString() : val),
		z.iso.date(ERROR_MESSAGES.DATE_OF_BIRTH_INVALID),
	),
	email: z.email(ERROR_MESSAGES.EMAIL_INVALID).optional(),
	userProfile: zodSolanaAddress('User Profile', ERROR_MESSAGES.USER_PROFILE_MAX_LENGTH),
	// Almacena la key de storage (no la URL completa), como imageKey en properties
	avatarUrl: z.string().nullable().optional(),
});

export type User = z.infer<typeof UserSchema>;
