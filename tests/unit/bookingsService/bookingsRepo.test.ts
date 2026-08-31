import type { Repository } from 'typeorm';

import { BookingStatus } from '@GestLabs2-0/stayke-escrow';
import { BookingsRepo } from '@/src/bookingsService/adapters/drivens/BookingsRepo.js';
import type { Booking as BookingEntity } from '@/src/bookingsService/entities/bookings.entity.js';
import { createMock, type Mock } from '@/tests/utils/mock.js';

describe('BookingsRepo', () => {
	let repo: BookingsRepo;
	let mockTypeOrmRepo: Mock<Repository<BookingEntity>>;

	beforeEach(() => {
		mockTypeOrmRepo = createMock<Repository<BookingEntity>>();
		repo = new BookingsRepo(mockTypeOrmRepo);
	});

	describe('updateStatus', () => {
		it('debe llamar a repo.update con el idPda y el nuevo status', async () => {
			const idPda = 'GAk7zcuMHh8XkHSFdWtt4vtiJZPp8MYadiET9KmEvixi';
			mockTypeOrmRepo.update.mockResolvedValue({
				generatedMaps: [],
				raw: [],
				affected: 1,
			} as never);

			await repo.updateStatus(idPda, BookingStatus.Completed);

			expect(mockTypeOrmRepo.update).toHaveBeenCalledWith(
				{ idPda },
				{ status: BookingStatus.Completed },
			);
		});
	});
});
