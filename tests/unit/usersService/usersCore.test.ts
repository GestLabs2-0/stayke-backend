import { UsersCore } from '@/src/usersService/app/usersCore.js';
import { ForUsersRepo } from '@/src/usersService/ports/drivens/ForUsersRepo.js';
import { createMock, Mock } from '@/tests/utils/mock.js';

const createUserData = {
	owner: 'TestOwnerPubkey1',
	name: 'Juan',
	lastName: 'Perez',
	dateOfBirth: '1995-06-15',
	email: 'juan@example.com',
};

const validUser = {
	owner: 'TestOwnerPubkey1',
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
			mockRepo.findByOwner.mockResolvedValue(null);
			mockRepo.findByEmail.mockResolvedValue(null);
			mockRepo.save.mockResolvedValue({
				owner: 'TestOwnerPubkey1',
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
			});

			const result = await core.createNewUser(createUserData);

			expect(result).toMatchObject(createUserData);
			expect(mockRepo.findByOwner).toHaveBeenCalledWith('TestOwnerPubkey1');
			expect(mockRepo.findByEmail).toHaveBeenCalledWith('juan@example.com');
			expect(mockRepo.save).toHaveBeenCalledWith(createUserData);
		});

		it('should throw if owner already exists', async () => {
			mockRepo.findByOwner.mockResolvedValue(validUser);

			await expect(core.createNewUser(createUserData)).rejects.toThrow(
				'User Already Exists',
			);

			expect(mockRepo.findByOwner).toHaveBeenCalledWith('TestOwnerPubkey1');
			expect(mockRepo.findByEmail).not.toHaveBeenCalled();
			expect(mockRepo.save).not.toHaveBeenCalled();
		});

		it('should throw if email already exists', async () => {
			mockRepo.findByOwner.mockResolvedValue(null);
			mockRepo.findByEmail.mockResolvedValue(validUser);

			await expect(core.createNewUser(createUserData)).rejects.toThrow(
				'Email Already Exist',
			);

			expect(mockRepo.findByOwner).toHaveBeenCalledWith('TestOwnerPubkey1');
			expect(mockRepo.findByEmail).toHaveBeenCalledWith('juan@example.com');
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

			mockRepo.findByOwner.mockResolvedValue(validUser);
			mockRepo.save.mockResolvedValue(mergedUser);

			const result = await core.editUser(validUser.owner, editData);

			expect(result).toMatchObject(mergedUser);
			expect(mockRepo.findByOwner).toHaveBeenCalledWith(validUser.owner);
			expect(mockRepo.save).toHaveBeenCalled();
		});

		it('should throw if user not found', async () => {
			mockRepo.findByOwner.mockResolvedValue(null);

			await expect(core.editUser('unknownOwner', { name: 'test' })).rejects.toThrow(
				'User not found',
			);

			expect(mockRepo.findByOwner).toHaveBeenCalledWith('unknownOwner');
			expect(mockRepo.save).not.toHaveBeenCalled();
		});

		it('should throw if email already exists during edit', async () => {
			const editData = { email: 'nuevo@email.com' };

			mockRepo.findByOwner.mockResolvedValue(validUser);
			mockRepo.findByEmail.mockResolvedValue(validUser);

			await expect(core.editUser(validUser.owner, editData)).rejects.toThrow(
				'This email is already registered',
			);

			expect(mockRepo.findByOwner).toHaveBeenCalledWith(validUser.owner);
			expect(mockRepo.findByEmail).toHaveBeenCalledWith('nuevo@email.com');
			expect(mockRepo.save).not.toHaveBeenCalled();
		});

		it('should save when editing without changing email', async () => {
			const editData = { name: 'SoloNombre', lastName: 'Cambio' };
			const mergedUser = { ...validUser, ...editData };

			mockRepo.findByOwner.mockResolvedValue(validUser);
			mockRepo.save.mockResolvedValue(mergedUser);

			const result = await core.editUser(validUser.owner, editData);

			expect(result).toMatchObject(mergedUser);
			expect(mockRepo.findByOwner).toHaveBeenCalledWith(validUser.owner);
			expect(mockRepo.findByEmail).not.toHaveBeenCalled();
			expect(mockRepo.save).toHaveBeenCalled();
		});
	});
});
