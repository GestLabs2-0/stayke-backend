import { z } from 'zod';

export const AuthTokensSchema = z.object({
	accessToken: z.string(),
	refreshToken: z.string(),
});

export type AuthTokens = z.infer<typeof AuthTokensSchema>;
