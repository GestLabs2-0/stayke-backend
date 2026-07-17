import { address, isSignature } from '@solana/kit';
import { z } from 'zod';

export const LoginRequestSchema = z.object({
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
		),
	signature: z
		.string()
		.min(128, 'La firma es requerida')
		.refine(
			signature => {
				if (isSignature(signature)) {
					return true;
				} else {
					return false;
				}
			},
			{ message: 'La signature no es valida' },
		),
});

export type LoginRequest = z.infer<typeof LoginRequestSchema>;
