import { createZodDto } from 'nestjs-zod';
import { z } from 'zod';

export const userUpdateSchema = z.object({
	name: z.string().max(44).describe('User name').optional(),
	lastName: z.string().max(44).describe('User Last Name').optional(),
	dateOfBirth: z.string().describe('User Date of Birth').optional(),
	email: z.email().max(45).describe('User Email').optional(),
});

export class userUpdateDto extends createZodDto(userUpdateSchema) {}
