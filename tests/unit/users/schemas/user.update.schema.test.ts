import { userUpdateSchema } from '@/src/users/schemas/user.update.schema.js';

const validUpdate = {
	name: 'Carlos',
	lastName: 'Garcia',
	dateOfBirth: '1990-01-01',
	email: 'carlos@test.com',
};

describe('userUpdateSchema', () => {
	it('should validate a complete update', () => {
		const result = userUpdateSchema.safeParse(validUpdate);
		expect(result.success).toBe(true);
	});

	it('should validate partial update (only name)', () => {
		const result = userUpdateSchema.safeParse({ name: 'Carlos' });
		expect(result.success).toBe(true);
	});

	it('should validate empty object (all fields optional)', () => {
		const result = userUpdateSchema.safeParse({});
		expect(result.success).toBe(true);
	});

	it('should fail if email is invalid', () => {
		const result = userUpdateSchema.safeParse({ email: 'not-an-email' });
		expect(result.success).toBe(false);
	});

	it('should fail if name exceeds max length', () => {
		const result = userUpdateSchema.safeParse({ name: 'a'.repeat(45) });
		expect(result.success).toBe(false);
	});
});
