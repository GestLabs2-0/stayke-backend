import { userStaykeSchema } from '@/src/users/schemas/user.stayke.schema.js';

const validUser = {
	owner: 'TestOwnerPubkey1',
	identity: 'IdentityPubkey1',
	reputation: 'ReputationPubkey1',
	deposited: '1000000',
	lending: null,
	staked: null,
	is_verified: false,
	listings: null,
	active_stay: null,
	name: 'Juan',
	lastName: 'Perez',
	dateOfBirth: '1995-06-15',
	email: 'juan@example.com',
};

describe('userStaykeSchema', () => {
	it('should validate a correct user', () => {
		const result = userStaykeSchema.safeParse(validUser);
		expect(result.success).toBe(true);
	});

	it('should fail if owner is missing', () => {
		const result = userStaykeSchema.safeParse({ ...validUser, owner: undefined });
		expect(result.success).toBe(false);
	});

	it('should fail if email is invalid', () => {
		const result = userStaykeSchema.safeParse({ ...validUser, email: 'not-an-email' });
		expect(result.success).toBe(false);
	});

	it('should fail if name exceeds max length', () => {
		const result = userStaykeSchema.safeParse({ ...validUser, name: 'a'.repeat(31) });
		expect(result.success).toBe(false);
	});

	it('should fail if listings is not a number', () => {
		const result = userStaykeSchema.safeParse({
			...validUser,
			listings: 'no-soy-numero',
		});
		expect(result.success).toBe(false);
	});
});
