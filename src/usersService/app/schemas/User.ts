import { z } from 'zod';

export const UserSchema = z.object({
	owner: z.string().max(44, 'La dirección Solana debe tener máximo 44 caracteres'),
	identity: z.string().max(44, 'El PDA de identidad debe tener máximo 44 caracteres'),
	reputation: z.string().max(44, 'El PDA de reputación debe tener máximo 44 caracteres'),
	deposited: z
		.string()
		.max(78, 'La dirección de depósito debe tener máximo 78 caracteres'),
	lending: z
		.string()
		.max(78, 'La dirección de lending debe tener máximo 78 caracteres')
		.nullable(),
	staked: z
		.string()
		.max(78, 'La dirección de staking debe tener máximo 78 caracteres')
		.nullable(),
	is_verified: z.boolean(),
	listings: z
		.number()
		.int('El número de listados debe ser un entero')
		.min(0, 'El número de listados no puede ser negativo')
		.max(65_535, 'El número de listados no puede superar 65,535')
		.nullable(),
	active_stay: z
		.string()
		.max(44, 'El PDA de estadía activa debe tener máximo 44 caracteres')
		.nullable(),
	name: z.string().max(30, 'El nombre debe tener máximo 30 caracteres'),
	lastName: z.string().max(30, 'El apellido debe tener máximo 30 caracteres'),
	dateOfBirth: z
		.string()
		.date('La fecha de nacimiento debe tener un formato de fecha válido'),
	email: z.string().email('El email no tiene un formato válido').optional(),
});

export type User = z.infer<typeof UserSchema>;
