import { address } from '@solana/kit';
import { z } from 'zod';

export const CreateUserSchema = z.object({
	owner: z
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
	name: z.string().max(30, 'El nombre debe tener máximo 30 caracteres'),
	lastName: z.string().max(30, 'El apellido debe tener máximo 30 caracteres'),
	dateOfBirth: z
		.string()
		.date('La fecha de nacimiento debe tener un formato de fecha válido'),
	email: z.string().email('El email no tiene un formato válido').optional(),
});

export type CreateUserDto = z.infer<typeof CreateUserSchema>;
