import { BadRequestException, ForbiddenException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

import { UserController } from '@/src/usersService/adapters/drivers/user.controller.js';
import type { CreateUser } from '@/src/usersService/app/schemas/CreateUser.js';
import type { User } from '@/src/usersService/app/schemas/User.js';
import type { ForManagingUsers } from '@/src/usersService/ports/drivers/ForManagingUsers.js';
import { createMock, Mock } from '@/tests/utils/mock.js';

const OWNER_A = '9fYLFVoVqwH37C3dyPi6cpeobfbQ2jtLpN5HgAYDDdkm';
const USER_PROFILE_PDA = 'BpRLT1eF2vGo5wD3hJ6kM9nPxQrStUvW7yZ8aBcD4fGh';

const validUser: User = {
	owner: OWNER_A,
	identity: null,
	reputation: '',
	deposited: 0,
	userProfile: USER_PROFILE_PDA,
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
};

describe('UserController', () => {
	let controller: UserController;
	let mockUsersCore: Mock<ForManagingUsers>;
	let mockConfigService: Mock<ConfigService>;

	beforeEach(() => {
		mockUsersCore = createMock<ForManagingUsers>();
		mockConfigService = createMock<ConfigService>();
		controller = new UserController(mockUsersCore, mockConfigService);
	});

	describe('createUser', () => {
		it('should create a user and return formatted response', async () => {
			const createDto: CreateUser = {
				owner: OWNER_A,
				name: 'Juan',
				lastName: 'Perez',
				phone: '1234567890',
				address: 'Calle Falsa 123',
				country: 'AR',
				dateOfBirth: '1995-06-15',
				email: 'juan@example.com',
			};

			mockUsersCore.createNewUser.mockResolvedValue(validUser);

			const result = await controller.createUser(createDto as never);

			expect(mockUsersCore.createNewUser).toHaveBeenCalledWith(createDto);
			expect(result).toEqual({
				data: validUser,
				message: 'User created successfully',
				status: true,
			});
		});
	});

	describe('getUsers', () => {
		it('should retrieve paginated list of users', async () => {
			mockUsersCore.getUsers.mockResolvedValue([[validUser], 1]);

			const result = await controller.getUsers(10, 0);

			expect(mockUsersCore.getUsers).toHaveBeenCalledWith(10, 0);
			expect(result).toEqual({
				data: [validUser],
				message: 'Users retrieved successfully',
				status: true,
				meta: {
					limit: 10,
					total: 1,
					totalPages: 1,
					page: 1,
					hasPreviousPage: false,
					hasNextPage: false,
				},
			});
		});

		it('should clamp limit if greater than 100 or less than equal 0', async () => {
			mockUsersCore.getUsers.mockResolvedValue([[validUser], 1]);

			await controller.getUsers(200, -5);

			expect(mockUsersCore.getUsers).toHaveBeenCalledWith(100, 0);
		});
	});

	describe('uploadAvatar', () => {
		it('should throw BadRequestException if buffer is missing', async () => {
			await expect(
				controller.uploadAvatar({ file: {} as never }, validUser),
			).rejects.toThrow(BadRequestException);
		});

		it('should upload avatar successfully', async () => {
			const mockFile = {
				buffer: Buffer.from('test'),
				mimetype: 'image/png',
				size: 4,
			};
			mockUsersCore.uploadAvatar.mockResolvedValue({
				...validUser,
				avatarUrl: 'avatars/avatar.png',
			});

			const result = await controller.uploadAvatar(
				{ file: mockFile as never },
				validUser,
			);

			expect(mockUsersCore.uploadAvatar).toHaveBeenCalledWith(validUser.owner, mockFile);
			expect(result.status).toBe(true);
			expect(result.message).toBe('Avatar updated successfully');
		});
	});

	describe('editUser', () => {
		it('should edit user and return response', async () => {
			const editDto = { name: 'Carlos' };
			mockUsersCore.editUser.mockResolvedValue({
				...validUser,
				name: 'Carlos',
			});

			const result = await controller.editUser(OWNER_A, editDto as never);

			expect(mockUsersCore.editUser).toHaveBeenCalledWith(OWNER_A, editDto);
			expect(result.status).toBe(true);
			expect(result.message).toBe('User updated successfully');
		});
	});

	describe('verifyIdentity', () => {
		it('should throw ForbiddenException if MVP flag is not true', async () => {
			mockConfigService.get.mockReturnValue('false');

			await expect(controller.verifyIdentity(validUser)).rejects.toThrow(
				ForbiddenException,
			);
			await expect(controller.verifyIdentity(validUser)).rejects.toThrow(
				'MVP mode is not enabled',
			);
			expect(mockUsersCore.verifyIdentity).not.toHaveBeenCalled();
		});

		it('should throw ForbiddenException if MVP flag is undefined', async () => {
			mockConfigService.get.mockReturnValue(undefined);

			await expect(controller.verifyIdentity(validUser)).rejects.toThrow(
				ForbiddenException,
			);
			expect(mockUsersCore.verifyIdentity).not.toHaveBeenCalled();
		});

		it('should call usersCore.verifyIdentity and return response when MVP=true', async () => {
			mockConfigService.get.mockReturnValue('true');
			const verifiedUser: User = {
				...validUser,
				identity: '8vHeSbTz5kLXEDTFTtNEdVixr8H7oqNJWPRkyQMCCqyS',
				isVerified: true,
				diditSessionStatus: 'Approved',
			};
			mockUsersCore.verifyIdentity.mockResolvedValue(verifiedUser);

			const result = await controller.verifyIdentity(validUser);

			expect(mockUsersCore.verifyIdentity).toHaveBeenCalledWith(validUser);
			expect(result).toEqual({
				data: verifiedUser,
				message: 'Identity verified successfully',
				status: true,
			});
		});
	});
});
