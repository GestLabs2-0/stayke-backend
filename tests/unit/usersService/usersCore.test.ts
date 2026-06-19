import { UsersCore } from '@/src/usersService/app/usersCore.js';
import { ForUsersRepo } from '@/src/usersService/ports/drivens/ForUsersRepo.js';
import { createMock, Mock } from '@/tests/utils/mock.js';

const OWNER_A = '9fYLFVoVqwH37C3dyPi6cpeobfbQ2jtLpN5HgAYDDdkm';
const OWNER_B = 'FnHyam9w4NZoWR6mKN1CuGBritdsEWZQa4Z4oawLZGxa';

const createUserData = {
	owner: OWNER_A,
	name: 'Juan',
	lastName: 'Perez',
	dateOfBirth: '1995-06-15',
	email: 'juan@example.com',
};

const validUser = {
	owner: OWNER_A,
	identity: '',
	reputation: '',
	deposited: '0',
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

describe('UsersCore', () => {
	let core: UsersCore;
	let mockRepo: Mock<ForUsersRepo>;

	beforeEach(() => {
		mockRepo = createMock<ForUsersRepo>();
		core = new UsersCore(mockRepo);
	});

	describe('createNewUser', () => {
		it('should create a user successfully', async () => {
			mockRepo.findBy.mockResolvedValue(null);
			mockRepo.save.mockResolvedValue(validUser);

			const result = await core.createNewUser(createUserData);

			expect(result).toMatchObject(createUserData);
			expect(mockRepo.findBy).toHaveBeenCalledWith({
				owner: OWNER_A,
				email: 'juan@example.com',
			});
			expect(mockRepo.save).toHaveBeenCalledWith(createUserData);
		});

		it('should throw if owner already exists', async () => {
			const userWithSameOwner = { ...validUser, email: 'otro@email.com' };
			mockRepo.findBy.mockResolvedValue(userWithSameOwner);

			await expect(core.createNewUser(createUserData)).rejects.toThrow(
				'User Already Exist',
			);

			expect(mockRepo.save).not.toHaveBeenCalled();
		});

		it('should throw if email already exists', async () => {
			const userWithSameEmail = { ...validUser, owner: OWNER_B };
			mockRepo.findBy.mockResolvedValue(userWithSameEmail);

			await expect(core.createNewUser(createUserData)).rejects.toThrow(
				'Email Already Exist',
			);

			expect(mockRepo.save).not.toHaveBeenCalled();
		});
	});

	describe('getUsers', () => {
		it('get users', async () => {
			mockRepo.find.mockResolvedValue([validUser]);
			const result = await core.getUsers();
			expect(result).toEqual([validUser]);
			expect(mockRepo.find).toHaveBeenCalled();
		});
	});

	describe('editUsers', () => {
		it('should edit a user successfully', async () => {
			const editData = { name: 'Pedro' };
			const mergedUser = { ...validUser, ...editData };

			mockRepo.findBy.mockResolvedValue(validUser);
			mockRepo.saveEditUser.mockResolvedValue(mergedUser);

			const result = await core.editUser(validUser.owner, editData);

			expect(result).toMatchObject(mergedUser);
			expect(mockRepo.findBy).toHaveBeenCalledWith({ owner: validUser.owner });
			expect(mockRepo.saveEditUser).toHaveBeenCalled();
		});

		it('should throw if user not found', async () => {
			mockRepo.findBy.mockResolvedValue(null);

			await expect(core.editUser(OWNER_B, { name: 'test' })).rejects.toThrow(
				'User not found',
			);

			expect(mockRepo.findBy).toHaveBeenCalledWith({ owner: OWNER_B });
			expect(mockRepo.saveEditUser).not.toHaveBeenCalled();
		});

		it('should throw if email already exists during edit', async () => {
			const editData = { email: 'nuevo@email.com' };
			const otherUser = { ...validUser, owner: OWNER_B, email: 'nuevo@email.com' };

			mockRepo.findBy.mockResolvedValueOnce(validUser);
			mockRepo.findBy.mockResolvedValueOnce(otherUser);

			await expect(core.editUser(validUser.owner, editData)).rejects.toThrow(
				'This email is already registered',
			);

			expect(mockRepo.findBy).toHaveBeenNthCalledWith(1, { owner: validUser.owner });
			expect(mockRepo.findBy).toHaveBeenNthCalledWith(2, { email: 'nuevo@email.com' });
			expect(mockRepo.saveEditUser).not.toHaveBeenCalled();
		});

		it('should save when editing without changing email', async () => {
			const editData = { name: 'SoloNombre', lastName: 'Cambio' };
			const mergedUser = { ...validUser, ...editData };

			mockRepo.findBy.mockResolvedValue(validUser);
			mockRepo.saveEditUser.mockResolvedValue(mergedUser);

			const result = await core.editUser(validUser.owner, editData);

			expect(result).toMatchObject(mergedUser);
			expect(mockRepo.findBy).toHaveBeenCalledWith({ owner: validUser.owner });
			expect(mockRepo.saveEditUser).toHaveBeenCalled();
		});
	});
});
