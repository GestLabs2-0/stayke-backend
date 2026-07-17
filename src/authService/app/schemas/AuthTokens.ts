import { z } from 'zod';

export const AuthTokensSchema = z.object({
	accessToken: z
		.string()
		.max(2048, 'El token de acceso no puede superar los 2048 caracteres'),
	refreshToken: z
		.string()
		.max(2048, 'El token de actualización no puede superar los 2048 caracteres'),
});

export type AuthTokens = z.infer<typeof AuthTokensSchema>;
