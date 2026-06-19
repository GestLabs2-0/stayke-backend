import { z } from 'zod';

export const EditUserSchema = z.object({
	name: z.string().max(30).optional(),
	lastName: z.string().max(30).optional(),
	dateOfBirth: z.string().date().optional(),
	email: z.string().email().max(45).optional(),
});

export type EditUserDto = z.infer<typeof EditUserSchema>;
