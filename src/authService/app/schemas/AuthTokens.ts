import { z } from 'zod';

import { ERROR_MESSAGES } from '@/src/shared/zodCustom/validationMessages.js';

export const AuthTokensSchema = z.object({
	accessToken: z.string().max(2048, ERROR_MESSAGES.ACCESS_TOKEN_MAX_LENGTH),
	refreshToken: z.string().max(2048, ERROR_MESSAGES.REFRESH_TOKEN_MAX_LENGTH),
});

export type AuthTokens = z.infer<typeof AuthTokensSchema>;
