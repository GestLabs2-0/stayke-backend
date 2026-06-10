import { Repository } from 'typeorm';

import { UsersStaykeService } from '@/src/users/api/users.stayke.service.js';
import { User_stayke } from '@/src/users/entities/user.stayke.entity.js';
import { createMock, Mock } from '@/tests/utils/mock.js';

const mockUsers = [
	{
		owner: 'OwnerPubkey1',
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
	},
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

describe('UsersStayke - getUsers', () => {
	let service: UsersStaykeService;
	let mockRepository: Mock<Repository<User_stayke>>;

	beforeEach(() => {
		mockRepository = createMock<Repository<User_stayke>>();
		service = new UsersStaykeService(mockRepository);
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
});
