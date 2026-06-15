import { address } from '@solana/kit';
import { createZodDto } from 'nestjs-zod';
import { z } from 'zod';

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

export const userStaykeSchema = z.object({
	owner: solanaAddress().describe('owner public key'),
	user_profile: solanaAddress().describe('User profile public key'),
	identity: solanaAddress().describe('identity public key'),
	reputation: solanaAddress().describe('reputation public key'),
	deposited: z.string().max(78).describe('deposited money in usdc'),
	lending: z.string().max(78).nullable().describe('lending'),
	staked: z.string().max(78).nullable().describe('staked'),
	is_verified: z.boolean().describe('user state'),
	listings: z.number().int().min(0).max(65_535).nullable(),
	active_stay: solanaAddress().nullable().describe('active stay'),
	name: z.string().max(30).describe('User Name'),
	lastName: z.string().max(30).describe('Last Name'),
	dateOfBirth: z.date().describe('User Date of Birth'),
	email: z.email().describe('User Email'),
});

export class UserStaykeDto extends createZodDto(userStaykeSchema) {}
