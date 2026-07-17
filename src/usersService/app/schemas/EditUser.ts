import { z } from 'zod';

export const EditUserSchema = z.object({
	name: z.string().max(30, 'El nombre debe tener máximo 30 caracteres').optional(),
	lastName: z.string().max(30, 'El apellido debe tener máximo 30 caracteres').optional(),
	dateOfBirth: z
		.string()
		.date('La fecha de nacimiento debe tener un formato de fecha válido')
		.optional(),
	email: z.string().email('El email no tiene un formato válido').optional(),
});

export type EditUserDto = z.infer<typeof EditUserSchema>;
