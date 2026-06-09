import { createZodDto } from 'nestjs-zod';
import { z } from 'zod';

export const userStaykeSchema = z.object({
	owner: z.string().max(44).describe('owner public key'),
	identity: z.string().max(44).describe('identity public key'),
	reputation: z.string().max(44).describe('reputation public key'),
	deposited: z.string().max(78).describe('deposited money in usdc'),
	lending: z.string().max(78).nullable().describe('lending'),
	staked: z.string().max(78).nullable().describe('staked'),
	is_verified: z.boolean().describe('user state'),
	listings: z.number().int().min(0).max(65_535).nullable(),
	active_stay: z.string().max(44).nullable().describe('active stay'),
	name: z.string().max(30).describe('User Name'),
	lastName: z.string().max(30).describe('Last Name'),
	dateOfBirth: z.string().describe('User Date of Birth'),
	email: z.email().max(45).describe('User Email'),
});

export class UserStaykeDto extends createZodDto(userStaykeSchema) {}
