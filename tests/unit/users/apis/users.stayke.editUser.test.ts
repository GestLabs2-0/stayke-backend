import { HttpException } from '@nestjs/common';
import { Repository } from 'typeorm';
import { z } from 'zod';

import { UsersStaykeService } from '@/src/users/api/users.stayke.service.js';
import { User_stayke } from '@/src/users/entities/user.stayke.entity.js';
import { userUpdateSchema } from '@/src/users/schemas/user.update.schema.js';
import { createMock, Mock } from '@/tests/utils/mock.js';

type ValidData = z.infer<typeof userUpdateSchema>;

const owner = 'TestOwnerPubkey1';
const otherOwner = 'OtherOwnerPubkey';

const validData: ValidData = {
	name: 'Joe',
	lastName: 'Doe',
	dateOfBirth: '1990-07-02',
	email: 'jhondoe@gmail.com',
};

function makeExistingUser(): User_stayke {
	return {
		owner,
		identity: 'IdentityPubkey1',
		reputation: 'ReputationPubkey1',
		deposited: '500000',
		lending: 'LendingPubkeyX',
		staked: 'StakedPubkeyX',
		is_verified: true,
		listings: 2,
		active_stay: null,
		name: 'NombreViejo',
		lastName: 'ApellidoViejo',
		dateOfBirth: '1990-01-01',
		email: 'viejo@email.com',
	} as unknown as User_stayke;
}

function makeMergedUser(): User_stayke {
	return {
		owner,
		identity: 'IdentityPubkey1',
		reputation: 'ReputationPubkey1',
		deposited: '500000',
		lending: 'LendingPubkeyX',
		staked: 'StakedPubkeyX',
		is_verified: true,
		listings: 2,
		active_stay: null,
		name: 'Joe',
		lastName: 'Doe',
		dateOfBirth: '1990-07-02',
		email: 'jhondoe@gmail.com',
	} as unknown as User_stayke;
}

function makeOtherUser(): User_stayke {
	return {
		owner: otherOwner,
		identity: 'IdentityPubkey1',
		reputation: 'ReputationPubkey1',
		deposited: '500000',
		lending: 'LendingPubkeyX',
		staked: 'StakedPubkeyX',
		is_verified: true,
		listings: 2,
		active_stay: null,
		name: 'NombreViejo',
		lastName: 'ApellidoViejo',
		dateOfBirth: '1990-01-01',
		email: 'jhondoe@gmail.com',
	} as unknown as User_stayke;
}

describe('UsersStayke - editUser', () => {
	let service: UsersStaykeService;
	let mockRepository: Mock<Repository<User_stayke>>;

	beforeEach(() => {
		mockRepository = createMock<Repository<User_stayke>>();
		service = new UsersStaykeService(mockRepository);
	});

	describe('EditUser', () => {
		it('should edit a user sucsessfully', async () => {
			const existingUser = makeExistingUser();
			const mergedUser = makeMergedUser();

			mockRepository.findOne
				.mockResolvedValueOnce(existingUser)
				.mockResolvedValueOnce(null);
			mockRepository.save.mockResolvedValue(mergedUser);

			const result = await service.editUser(owner, validData);

			expect(result).toEqual(mergedUser);
			expect(mockRepository.findOne.mock.calls[0][0]).toEqual({
				where: { owner },
			});
			expect(mockRepository.findOne.mock.calls[1][0]).toEqual({
				where: { email: validData.email },
			});
			expect(mockRepository.save.mock.calls[0][0]).toEqual(
				expect.objectContaining({
					owner,
					name: 'Joe',
					email: 'jhondoe@gmail.com',
				}),
			);
			expect(mockRepository.findOne.mock.calls).toHaveLength(2);
			expect(mockRepository.save.mock.calls).toHaveLength(1);
		});

		it('should throw if owner does not exist', async () => {
			mockRepository.findOne.mockResolvedValue(null);

			const result = service.editUser(owner, validData);
			await expect(result).rejects.toThrow(HttpException);
			await expect(result).rejects.toThrow('User not found');

			expect(mockRepository.findOne.mock.calls[0][0]).toEqual({
				where: { owner },
			});
			expect(mockRepository.findOne.mock.calls).toHaveLength(1);
		});

		it('email already exists', async () => {
			const existingUser = makeExistingUser();
			const otherUser = makeOtherUser();

			mockRepository.findOne
				.mockResolvedValueOnce(existingUser)
				.mockResolvedValueOnce(otherUser);

			const result = service.editUser(owner, validData);
			await expect(result).rejects.toThrow(HttpException);
			await expect(result).rejects.toThrow('This email is already registered');

			expect(mockRepository.findOne.mock.calls[0][0]).toEqual({
				where: { owner },
			});
			expect(mockRepository.findOne.mock.calls[1][0]).toEqual({
				where: { email: validData.email },
			});
			expect(mockRepository.findOne.mock.calls).toHaveLength(2);
		});

		it('should succeed when updating without changing email', async () => {
			const existingUser = makeExistingUser();
			const updateWithoutEmail: ValidData = {
				name: 'OnlyName',
				lastName: 'Change',
				dateOfBirth: '1992-05-10',
			};

			const expected = {
				owner,
				identity: 'IdentityPubkey1',
				reputation: 'ReputationPubkey1',
				deposited: '500000',
				lending: 'LendingPubkeyX',
				staked: 'StakedPubkeyX',
				is_verified: true,
				listings: 2,
				active_stay: null,
				name: 'OnlyName',
				lastName: 'Change',
				dateOfBirth: '1992-05-10',
				email: 'viejo@email.com',
			} as unknown as User_stayke;

			mockRepository.findOne.mockResolvedValueOnce(existingUser);
			mockRepository.save.mockResolvedValue(expected);

			const result = await service.editUser(owner, updateWithoutEmail);

			expect(result).toEqual(expected);
			expect(mockRepository.findOne.mock.calls[0][0]).toEqual({
				where: { owner },
			});
			expect(mockRepository.save.mock.calls[0][0]).toEqual(expected);
			expect(mockRepository.findOne.mock.calls).toHaveLength(1);
			expect(mockRepository.save.mock.calls).toHaveLength(1);
		});
	});
});
