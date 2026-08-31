import {
	BadRequestException,
	ConflictException,
	NotFoundException,
} from '@nestjs/common';

import type { ForIdentityOps } from '@/src/shared/solana/solana.interface.js';
import type { StorageService } from '@/src/shared/storage/storage.port.js';
import type { CreateUser } from '@/src/usersService/app/schemas/CreateUser.js';
import type { User } from '@/src/usersService/app/schemas/User.js';
import { UsersCore } from '@/src/usersService/app/usersCore.js';
import { ForUsersRepo } from '@/src/usersService/ports/drivens/ForUsersRepo.js';
import { createMock, Mock } from '@/tests/utils/mock.js';

const OWNER_A = '9fYLFVoVqwH37C3dyPi6cpeobfbQ2jtLpN5HgAYDDdkm';
const OWNER_B = 'FnHyam9w4NZoWR6mKN1CuGBritdsEWZQa4Z4oawLZGxa';

const createUserData = {
	owner: OWNER_A,
	name: 'Juan',
	lastName: 'Perez',
	phone: '1234567890',
	address: 'Calle Falsa 123',
	country: 'AR',
	dateOfBirth: '1995-06-15',
	email: 'juan@example.com',
} satisfies CreateUser;

const validUser = {
	owner: OWNER_A,
	identity: null,
	reputation: '',
	deposited: 0,
	userProfile: '',
	lending: 0,
	staked: 0,
	isVerified: false,
	diditSessionStatus: 'Not Started',
	listings: 0,
	activeStay: null,
	name: 'Juan',
	lastName: 'Perez',
	phone: '1234567890',
	address: 'Calle Falsa 123',
	country: 'AR',
	dateOfBirth: '1995-06-15',
	email: 'juan@example.com',
} satisfies User;

const mockStorage: StorageService = {
	uploadImage: async () => '',
	replaceImage: async () => '',
	deleteImage: async () => {
		// empty
	},
	buildPublicUrl: (key: string) => `https://cdn.stayke.test/${key}`,
};

describe('UsersCore', () => {
	let core: UsersCore;
	let mockRepo: Mock<ForUsersRepo>;
	let mockSolana: Mock<ForIdentityOps>;

	beforeEach(() => {
		mockRepo = createMock<ForUsersRepo>();
		mockSolana = createMock<ForIdentityOps>();
		core = new UsersCore(mockRepo, mockStorage, mockSolana);
	});

	describe('createNewUser', () => {
		it('should create a user successfully', async () => {
			mockRepo.findOne.mockResolvedValue(null);
			mockRepo.save.mockResolvedValue(validUser);

			const result = await core.createNewUser(createUserData);

			expect(result).toMatchObject(createUserData);
			expect(mockRepo.findOne).toHaveBeenCalledWith({
				owner: OWNER_A,
				email: 'juan@example.com',
			});
			expect(mockRepo.save).toHaveBeenCalledWith(validUser);
		});

		it('should throw if owner already exists', async () => {
			const userWithSameOwner = { ...validUser, email: 'otro@email.com' };
			mockRepo.findOne.mockResolvedValue(userWithSameOwner);

			await expect(core.createNewUser(createUserData)).rejects.toThrow(ConflictException);

			expect(mockRepo.save).not.toHaveBeenCalled();
		});

		it('should normalize email to lowercase on creation', async () => {
			mockRepo.findOne.mockResolvedValue(null);
			mockRepo.save.mockResolvedValue(validUser);

			await core.createNewUser({
				...createUserData,
				email: 'JUAN@Example.COM',
			});

			expect(mockRepo.findOne).toHaveBeenCalledWith({
				owner: OWNER_A,
				email: 'juan@example.com',
			});
			expect(mockRepo.save).toHaveBeenCalledWith(
				expect.objectContaining({ email: 'juan@example.com' }),
			);
		});

		it('should throw if email already exists', async () => {
			const userWithSameEmail = { ...validUser, owner: OWNER_B };
			mockRepo.findOne.mockResolvedValue(userWithSameEmail);

			await expect(core.createNewUser(createUserData)).rejects.toThrow(ConflictException);

			expect(mockRepo.save).not.toHaveBeenCalled();
		});
	});

	describe('getUsers', () => {
		it('should return users with total count', async () => {
			mockRepo.find.mockResolvedValue([[validUser], 1]);
			const result = await core.getUsers();
			expect(result).toEqual([[validUser], 1]);
			expect(mockRepo.find).toHaveBeenCalledWith(undefined, undefined);
		});

		it('should pass limit and offset to repo', async () => {
			mockRepo.find.mockResolvedValue([[validUser], 1]);
			const [users] = await core.getUsers(5, 10);
			expect(users).toEqual([validUser]);
			expect(mockRepo.find).toHaveBeenCalledWith(5, 10);
		});

		it('should pass through raw values without validation', async () => {
			mockRepo.find.mockResolvedValue([[validUser], 1]);
			const [users] = await core.getUsers(999, -1);
			expect(users).toEqual([validUser]);
			expect(mockRepo.find).toHaveBeenCalledWith(999, -1);
		});
	});

	describe('editUsers', () => {
		it('should edit a user successfully', async () => {
			const editData = { name: 'Pedro' };
			const mergedUser = { ...validUser, ...editData };

			mockRepo.findOne.mockResolvedValue(validUser);
			mockRepo.saveEditUser.mockResolvedValue(mergedUser);

			const result = await core.editUser(validUser.owner, editData);

			expect(result).toMatchObject(mergedUser);
			expect(mockRepo.findOne).toHaveBeenCalledWith({ owner: validUser.owner });
			expect(mockRepo.saveEditUser).toHaveBeenCalled();
		});

		it('should throw if user not found', async () => {
			mockRepo.findOne.mockResolvedValue(null);

			await expect(core.editUser(OWNER_B, { name: 'test' })).rejects.toThrow(
				NotFoundException,
			);

			expect(mockRepo.findOne).toHaveBeenCalledWith({ owner: OWNER_B });
			expect(mockRepo.saveEditUser).not.toHaveBeenCalled();
		});

		it('should throw if email already exists during edit', async () => {
			const editData = { email: 'nuevo@email.com' };
			const otherUser = { ...validUser, owner: OWNER_B, email: 'nuevo@email.com' };

			mockRepo.findOne.mockResolvedValueOnce(otherUser);

			await expect(core.editUser(validUser.owner, editData)).rejects.toThrow(
				ConflictException,
			);

			expect(mockRepo.findOne).toHaveBeenCalledWith({ email: 'nuevo@email.com' });
			expect(mockRepo.saveEditUser).not.toHaveBeenCalled();
		});

		it('should normalize email to lowercase on edit', async () => {
			mockRepo.findOne
				.mockResolvedValueOnce(null) // no conflict with existing email
				.mockResolvedValueOnce(validUser); // user found by owner
			mockRepo.saveEditUser.mockResolvedValue(validUser);

			await core.editUser(validUser.owner, { email: 'JUAN@Example.COM' });

			expect(mockRepo.findOne).toHaveBeenCalledWith({
				email: 'juan@example.com',
			});
			expect(mockRepo.saveEditUser).toHaveBeenCalledWith(
				expect.objectContaining({ email: 'juan@example.com' }),
			);
		});

		it('should save when editing without changing email', async () => {
			const editData = { name: 'SoloNombre', lastName: 'Cambio' };
			const mergedUser = { ...validUser, ...editData };

			mockRepo.findOne.mockResolvedValue(validUser);
			mockRepo.saveEditUser.mockResolvedValue(mergedUser);

			const result = await core.editUser(validUser.owner, editData);

			expect(result).toMatchObject(mergedUser);
			expect(mockRepo.findOne).toHaveBeenCalledWith({ owner: validUser.owner });
			expect(mockRepo.saveEditUser).toHaveBeenCalled();
		});
	});

	describe('verifyIdentity', () => {
		const USER_PROFILE_PDA = 'BpRLT1eF2vGo5wD3hJ6kM9nPxQrStUvW7yZ8aBcD4fGh';
		const IDENTITY_PDA = '8vHeSbTz5kLXEDTFTtNEdVixr8H7oqNJWPRkyQMCCqyS';
		const userWithProfile: User = {
			...validUser,
			userProfile: USER_PROFILE_PDA,
		};

		it('should throw BadRequestException if userProfile is not a valid Solana address', async () => {
			const invalidUser = { ...validUser, userProfile: 'invalid-address' };

			await expect(core.verifyIdentity(invalidUser)).rejects.toThrow(BadRequestException);
			expect(mockSolana.createIdentity).not.toHaveBeenCalled();
			expect(mockSolana.linkIdentity).not.toHaveBeenCalled();
		});

		it('should create identity, link to userProfile, and save updated user', async () => {
			const mockId = new Uint8Array([1, 2, 3, 4]);
			mockSolana.createIdentity.mockResolvedValue({
				signature: 'sig-identity',
				identityPda: IDENTITY_PDA,
				id: mockId,
			});
			mockSolana.linkIdentity.mockResolvedValue({
				signature: 'sig-link',
				identityPda: IDENTITY_PDA,
				userProfilePda: USER_PROFILE_PDA,
			});
			mockRepo.saveEditUser.mockImplementation(async user => user);

			const result = await core.verifyIdentity(userWithProfile);

			expect(mockSolana.createIdentity).toHaveBeenCalledWith(
				expect.objectContaining({
					country: 'AR',
					docType: 'PASSPORT',
					docNumber: expect.any(String),
				}),
			);
			expect(mockSolana.linkIdentity).toHaveBeenCalledWith({
				id: mockId,
				authority: USER_PROFILE_PDA,
			});
			expect(mockRepo.saveEditUser).toHaveBeenCalledWith({
				...userWithProfile,
				identity: IDENTITY_PDA,
				isVerified: true,
				diditSessionStatus: 'Approved',
			});
			expect(result.isVerified).toBe(true);
			expect(result.identity).toBe(IDENTITY_PDA);
			expect(result.diditSessionStatus).toBe('Approved');
		});

		it('should propagate errors when solana throws', async () => {
			mockSolana.createIdentity.mockRejectedValue(new Error('Solana error'));

			await expect(core.verifyIdentity(userWithProfile)).rejects.toThrow('Solana error');
			expect(mockSolana.linkIdentity).not.toHaveBeenCalled();
			expect(mockRepo.saveEditUser).not.toHaveBeenCalled();
		});
	});
});
