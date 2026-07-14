import { z } from 'zod';

export const NonceResponseSchema = z.object({
	nonce: z.string().max(64).describe('Token de un solo uso para firmar'),
	message: z
		.string()
		.max(2048, 'El mensaje a firmar no puede superar los 2048 caracteres')
		.describe('Mensaje que el usuario debe firmar con su wallet Solana'),
	expiresAt: z.date().describe('Fecha y hora de expiración del nonce'),
});

export type NonceResponse = z.infer<typeof NonceResponseSchema>;
