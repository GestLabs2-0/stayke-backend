import { address } from '@solana/kit';
import { createZodDto } from 'nestjs-zod';
import { z } from 'zod';

import { apiResponseSchema } from '@/src/shared/swagger/schemas/apiResponse.schema.js';

const solanaAddress = () =>
	z.string().refine(
		val => {
			try {
				address(val);
				return true;
			} catch {
				return false;
			}
		},
		{ message: 'Invalid Solana address' },
	);

const userDataSchema = z.object({
	owner: z.string(),
	user_profile: z.string(),
	identity: z.string(),
	reputation: z.string(),
	deposited: z.string(),
	lending: z.string().nullable(),
	staked: z.string().nullable(),
	is_verified: z.boolean(),
	listings: z.number().int().nullable(),
	active_stay: z.string().nullable(),
	name: z.string(),
	lastName: z.string(),
	dateOfBirth: z.preprocess(
		val => (val instanceof Date ? val.toISOString() : val),
		z.iso.date(),
	),
	email: z.string(),
});

export const createUserSchema = z
	.object({
		owner: solanaAddress().describe('owner public key'),
		user_profile: solanaAddress().describe('User profile public key'),
		identity: solanaAddress().describe('identity public key'),
		reputation: solanaAddress().describe('reputation public key'),
		name: z
			.string()
			.max(30, 'Máximo 30 carácteres permitidos para el nombre')
			.describe('User Name'),
		lastName: z
			.string()
			.max(30, 'Máximo 30 carácteres permitidos para el apellido')
			.describe('Last Name'),

		dateOfBirth: z.iso.date().describe('User born date'),
		email: z.email().optional().describe('User Email'),
	})
	.strict();

export class CreateUserDto extends createZodDto(createUserSchema) {}

export const CreateUserResponseSchema = apiResponseSchema(userDataSchema);
export class CreateUserResponseDto extends createZodDto(CreateUserResponseSchema) {}
