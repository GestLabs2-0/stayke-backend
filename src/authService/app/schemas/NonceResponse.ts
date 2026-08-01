import { z } from 'zod';

export const NonceResponseSchema = z.object({
	message: z
		.string()
		.max(2048, 'El mensaje a firmar no puede superar los 2048 caracteres')
		.describe('Mensaje que el usuario debe firmar con su wallet Solana'),
	expiresAt: z.string().datetime().describe('Fecha y hora de expiración del nonce'),
});

export type NonceResponse = z.infer<typeof NonceResponseSchema>;
