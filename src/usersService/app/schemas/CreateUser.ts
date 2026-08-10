import { address } from '@solana/kit';
import { z } from 'zod';

import { ERROR_MESSAGES } from '@/src/shared/zodCustom/validationMessages.js';
import { zodIso2Country } from '@/src/shared/zodCustom/zodIso2Country.js';

export const CreateUserSchema = z.object({
	owner: z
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
	name: z.string().max(30, ERROR_MESSAGES.NAME_MAX_LENGTH),
	lastName: z.string().max(30, ERROR_MESSAGES.LAST_NAME_MAX_LENGTH),
	phone: z.string().max(30, ERROR_MESSAGES.PHONE_MAX_LENGTH),
	address: z.string().max(500, ERROR_MESSAGES.ADDRESS_MAX_LENGTH),
	country: zodIso2Country('Country', ERROR_MESSAGES.COUNTRY_ISO2_INVALID),
	dateOfBirth: z.preprocess(
		val => (val instanceof Date ? val.toISOString() : val),
		z.iso.date(ERROR_MESSAGES.DATE_OF_BIRTH_INVALID),
	),
	email: z.email(ERROR_MESSAGES.EMAIL_INVALID).optional(),
});

export type CreateUser = z.infer<typeof CreateUserSchema>;
