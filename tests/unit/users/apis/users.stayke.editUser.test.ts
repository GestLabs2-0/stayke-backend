import { HttpException } from '@nestjs/common';
import { Repository } from 'typeorm';
import { z } from 'zod';

import { UsersStaykeService } from '@/src/users/api/users.stayke.service.js';
import { User_stayke } from '@/src/users/entities/user.stayke.entity.js';
import { userUpdateSchema } from '@/src/users/schemas/user.update.schema.js';
import { createMock, Mock } from '@/tests/utils/mock.js';

type ValidData = z.infer<typeof userUpdateSchema>;

const owner = 'TestOwnerPubkey1';

const validData: ValidData = {
	name: 'Joe',
	lastName: 'Doe',
	dateOfBirth: '1990-07-02',
	email: 'jhondoe@gmail.com',
};

const existingUser = {
	owner: 'TestOwnerPubkey1',
	identity: 'IdentityPubkey1',
	name: 'NombreViejo',
	email: 'viejo@email.com',
};

const mergedUser = { ...existingUser, ...validData };

describe('UsersStayke - editUser', () => {
	let service: UsersStaykeService;
	let mockRepository: Mock<Repository<User_stayke>>;

	beforeEach(() => {
		mockRepository = createMock<Repository<User_stayke>>();
		service = new UsersStaykeService(mockRepository);
	});

	describe('EditUser', () => {
		it('should edit a user sucsessfully', async () => {
			mockRepository.findOne
				.mockResolvedValueOnce(existingUser as unknown as User_stayke)
				.mockResolvedValueOnce(null);
			mockRepository.save.mockResolvedValue(mergedUser as unknown as User_stayke);
			const result = await service.editUser(owner, validData);
			expect(result).toEqual(mergedUser);
			expect(mockRepository.findOne.mock.calls).toHaveLength(2);
			expect(mockRepository.save.mock.calls).toHaveLength(1);
		});

		it('should throw if owner does not exist', async () => {
			mockRepository.findOne.mockResolvedValue(null);

			const result = service.editUser(owner, validData);
			await expect(result).rejects.toThrow(HttpException);
			await expect(result).rejects.toThrow('User not found');

			expect(mockRepository.findOne.mock.calls).toHaveLength(1);
		});

		it('email already exists', async () => {
			mockRepository.findOne
				.mockResolvedValueOnce(existingUser as unknown as User_stayke)
				.mockResolvedValueOnce(existingUser as unknown as User_stayke);
			const result = service.editUser(owner, validData);
			await expect(result).rejects.toThrow(HttpException);
			await expect(result).rejects.toThrow('This email is already registered');

			expect(mockRepository.findOne.mock.calls).toHaveLength(2);
		});
	});
});
