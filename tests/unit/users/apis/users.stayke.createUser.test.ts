import { HttpException } from '@nestjs/common';
import { Repository } from 'typeorm';
import { z } from 'zod';

import { UsersStaykeService } from '@/src/users/api/users.stayke.service.js';
import { User_stayke } from '@/src/users/entities/user.stayke.entity.js';
import { userStaykeSchema } from '@/src/users/schemas/user.stayke.schema.js';
import { createMock, Mock } from '@/tests/utils/mock.js';

type ValidUser = z.infer<typeof userStaykeSchema>;

const validUser: ValidUser = {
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

describe('UsersStayke - createNewUser', () => {
	let service: UsersStaykeService;
	let mockRepository: Mock<Repository<User_stayke>>;

	beforeEach(() => {
		mockRepository = createMock<Repository<User_stayke>>();
		service = new UsersStaykeService(mockRepository);
	});

	describe('createNewUser', () => {
		it('should create a user sucsessfully', async () => {
			mockRepository.findOne.mockResolvedValue(null);
			mockRepository.create.mockReturnValue(validUser as unknown as User_stayke);
			mockRepository.save.mockResolvedValue(validUser as unknown as User_stayke);

			const result = await service.createNewUser(validUser);

			expect(result).toEqual(validUser);
			expect(mockRepository.findOne.mock.calls[0][0]).toEqual({
				where: { owner: validUser.owner },
			});
			expect(mockRepository.findOne.mock.calls[1][0]).toEqual({
				where: { email: validUser.email },
			});
			expect(mockRepository.create.mock.calls[0][0]).toEqual(validUser);
			expect(mockRepository.save.mock.calls[0][0]).toEqual(validUser);
			expect(mockRepository.findOne.mock.calls).toHaveLength(2);
			expect(mockRepository.create.mock.calls).toHaveLength(1);
			expect(mockRepository.save.mock.calls).toHaveLength(1);
		});

		it('should throw if owner already exists', async () => {
			mockRepository.findOne.mockResolvedValue(validUser as unknown as User_stayke);

			const result = service.createNewUser(validUser);
			await expect(result).rejects.toThrow(HttpException);
			await expect(result).rejects.toThrow('User already exist');

			expect(mockRepository.findOne.mock.calls[0][0]).toEqual({
				where: { owner: validUser.owner },
			});
			expect(mockRepository.findOne.mock.calls).toHaveLength(1);
		});

		it('should throw if email already exists', async () => {
			mockRepository.findOne
				.mockResolvedValueOnce(null)
				.mockResolvedValueOnce(validUser as unknown as User_stayke);

			const result = service.createNewUser(validUser);
			await expect(result).rejects.toThrow(HttpException);
			await expect(result).rejects.toThrow('This email is already registered');

			expect(mockRepository.findOne.mock.calls[0][0]).toEqual({
				where: { owner: validUser.owner },
			});
			expect(mockRepository.findOne.mock.calls[1][0]).toEqual({
				where: { email: validUser.email },
			});
			expect(mockRepository.findOne.mock.calls).toHaveLength(2);
		});
	});
});
