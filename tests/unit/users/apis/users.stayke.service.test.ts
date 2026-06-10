import { HttpException } from '@nestjs/common';
import { Repository } from 'typeorm';
import { z } from 'zod';

import { UsersStaykeService } from '@/src/users/api/users.stayke.service.js';
import { User_stayke } from '@/src/users/entities/user.stayke.entity.js';
import { userStaykeSchema } from '@/src/users/schemas/user.stayke.schema.js';
import { userUpdateSchema } from '@/src/users/schemas/user.update.schema.js';
import { createMock, Mock } from '@/tests/utils/mock.js';

type ValidUser = z.infer<typeof userStaykeSchema>;
type ValidUpdateData = z.infer<typeof userUpdateSchema>;

const owner = 'TestOwnerPubkey1';

const validUser: ValidUser = {
	owner,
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

const validUpdateData: ValidUpdateData = {
	name: 'Joe',
	lastName: 'Doe',
	dateOfBirth: '1990-07-02',
	email: 'jhondoe@gmail.com',
};

const existingUser = {
	owner,
	identity: 'IdentityPubkey1',
	name: 'NombreViejo',
	email: 'viejo@email.com',
};

const mergedUser = { ...existingUser, ...validUpdateData };

const mockUsers = [
	validUser,
	{
		owner: 'OwnerPubkey2',
		identity: 'IdentityPubkey2',
		reputation: 'ReputationPubkey2',
		deposited: '2000000',
		lending: null,
		staked: null,
		is_verified: true,
		listings: 3,
		active_stay: null,
		name: 'Maria',
		lastName: 'Gomez',
		dateOfBirth: '1990-03-22',
		email: 'maria@example.com',
	},
];

describe('UsersStaykeService', () => {
	let service: UsersStaykeService;
	let mockRepository: Mock<Repository<User_stayke>>;

	beforeEach(() => {
		mockRepository = createMock<Repository<User_stayke>>();
		service = new UsersStaykeService(mockRepository);
	});

	describe('createNewUser', () => {
		it('should create a user successfully', async () => {
			mockRepository.findOne.mockResolvedValue(null);
			mockRepository.create.mockReturnValue(validUser as unknown as User_stayke);
			mockRepository.save.mockResolvedValue(validUser as unknown as User_stayke);

			const result = await service.createNewUser(validUser);

			expect(result).toEqual(validUser);
			expect(mockRepository.findOne.mock.calls).toHaveLength(2);
			expect(mockRepository.create.mock.calls).toHaveLength(1);
			expect(mockRepository.save.mock.calls).toHaveLength(1);
		});

		it('should throw if owner already exists', async () => {
			mockRepository.findOne.mockResolvedValue(validUser as unknown as User_stayke);

			const result = service.createNewUser(validUser);
			await expect(result).rejects.toThrow(HttpException);
			await expect(result).rejects.toThrow('User already exist');

			expect(mockRepository.findOne.mock.calls).toHaveLength(1);
		});

		it('should throw if email already exists', async () => {
			mockRepository.findOne
				.mockResolvedValueOnce(null)
				.mockResolvedValueOnce(validUser as unknown as User_stayke);

			const result = service.createNewUser(validUser);
			await expect(result).rejects.toThrow(HttpException);
			await expect(result).rejects.toThrow('This email is already registered');

			expect(mockRepository.findOne.mock.calls).toHaveLength(2);
		});
	});

	describe('getUsers', () => {
		it('should return all users', async () => {
			mockRepository.find.mockResolvedValue(mockUsers as unknown as User_stayke[]);

			const result = await service.getUsers();

			expect(result).toEqual(mockUsers);
			expect(mockRepository.find.mock.calls).toHaveLength(1);
		});

		it('should return an empty array if no users exist', async () => {
			mockRepository.find.mockResolvedValue([]);

			const result = await service.getUsers();

			expect(result).toEqual([]);
			expect(mockRepository.find.mock.calls).toHaveLength(1);
		});
	});

	describe('editUser', () => {
		it('should edit a user successfully', async () => {
			mockRepository.findOne
				.mockResolvedValueOnce(existingUser as unknown as User_stayke)
				.mockResolvedValueOnce(null);
			mockRepository.save.mockResolvedValue(mergedUser as unknown as User_stayke);

			const result = await service.editUser(owner, validUpdateData);

			expect(result).toEqual(mergedUser);
			expect(mockRepository.findOne.mock.calls).toHaveLength(2);
			expect(mockRepository.save.mock.calls).toHaveLength(1);
		});

		it('should throw if owner does not exist', async () => {
			mockRepository.findOne.mockResolvedValue(null);

			const result = service.editUser(owner, validUpdateData);
			await expect(result).rejects.toThrow(HttpException);
			await expect(result).rejects.toThrow('User not found');

			expect(mockRepository.findOne.mock.calls).toHaveLength(1);
		});

		it('should throw if email already exists', async () => {
			mockRepository.findOne
				.mockResolvedValueOnce(existingUser as unknown as User_stayke)
				.mockResolvedValueOnce(existingUser as unknown as User_stayke);

			const result = service.editUser(owner, validUpdateData);
			await expect(result).rejects.toThrow(HttpException);
			await expect(result).rejects.toThrow('This email is already registered');

			expect(mockRepository.findOne.mock.calls).toHaveLength(2);
		});
	});
});
