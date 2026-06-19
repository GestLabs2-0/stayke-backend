import { z } from 'zod';

export const CreateUserSchema = z.object({
	owner: z.string().max(44),
	name: z.string().max(30),
	lastName: z.string().max(30),
	dateOfBirth: z.string().date(),
	email: z.email(),
});

export type CreateUserDto = z.infer<typeof CreateUserSchema>;
