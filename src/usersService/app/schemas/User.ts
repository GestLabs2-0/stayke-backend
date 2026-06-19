import { z } from 'zod';

export const UserSchema = z.object({
	owner: z.string().max(44),
	identity: z.string().max(44),
	reputation: z.string().max(44),
	deposited: z.string().max(78),
	lending: z.string().max(78).nullable(),
	staked: z.string().max(78).nullable(),
	is_verified: z.boolean(),
	listings: z.number().int().min(0).max(65_535).nullable(),
	active_stay: z.string().max(44).nullable(),
	name: z.string().max(30),
	lastName: z.string().max(30),
	dateOfBirth: z.string().date(),
	email: z.email().optional(),
});

export type User = z.infer<typeof UserSchema>;
