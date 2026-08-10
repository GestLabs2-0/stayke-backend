import { z } from 'zod';

import { ERROR_MESSAGES } from '@/src/shared/zodCustom/validationMessages.js';

export const EditUserSchema = z.object({
	name: z.string().max(30, ERROR_MESSAGES.NAME_MAX_LENGTH).optional(),
	lastName: z.string().max(30, ERROR_MESSAGES.LAST_NAME_MAX_LENGTH).optional(),
	dateOfBirth: z.string().date(ERROR_MESSAGES.DATE_OF_BIRTH_INVALID).optional(),
	email: z.string().email(ERROR_MESSAGES.EMAIL_INVALID).optional(),
});

export type EditUserDto = z.infer<typeof EditUserSchema>;
