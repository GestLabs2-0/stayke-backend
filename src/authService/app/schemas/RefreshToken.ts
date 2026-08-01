import { address } from '@solana/kit';
import { z } from 'zod';

// TODO: chequear la utilidad de este schema en los proximos PRs

export const RefreshTokenSchema = z.object({
	token: z
		.string()
		.max(256, 'El refresh token no puede superar los 256 caracteres')
		.describe('Valor único del refresh token'),
	address: z
		.string()
		.max(44, 'La dirección Solana debe tener máximo 44 caracteres')
		.refine(
			val => {
				try {
					address(val);
					return true;
				} catch {
					return false;
				}
			},
			{ message: 'La dirección Solana no es válida' },
		)
		.describe('Dirección Solana del usuario propietario'),
	expiresAt: z.string().datetime().describe('Fecha y hora de expiración del token'),
	revoked: z.boolean().default(false).describe('Indica si el token fue revocado'),
	createdAt: z.string().datetime().describe('Fecha y hora de creación del token'),
});

export type RefreshToken = z.infer<typeof RefreshTokenSchema>;
