import {
	BadRequestException,
	ConflictException,
	NotFoundException,
} from '@nestjs/common';
import { vi } from 'vitest';

import { ReviewsCore } from '@/src/reviewsService/app/reviewsCore.js';
import type { CreateReviewDto } from '@/src/reviewsService/app/schemas/CreateReview.js';
import type { Review } from '@/src/reviewsService/app/schemas/Review.js';
import type { ReviewFilters } from '@/src/reviewsService/app/schemas/ReviewFilters.js';
import type { ForReviewsRepo } from '@/src/reviewsService/ports/drivens/ForReviewsRepo.js';
import { createMock, Mock } from '@/tests/utils/mock.js';

const VALID_ADDRESS = 'GAk7zcuMHh8XkHSFdWtt4vtiJZPp8MYadiET9KmEvixi';
const VALID_ADDRESS_2 = '2qQusCyYK6Lv8wR2hi3ZNEEJgcTZnKYWo5kDMAZ61Aqj';
const VALID_ADDRESS_3 = '9xQusCyYK6Lv8wR2hi3ZNEEJgcTZnKYWo5kDMAZ61Abc';
const VALID_HASH = 'a'.repeat(64);

const mockReview = (overrides: Partial<Review> = {}): Review => ({
	id: 1,
	bookingPubkey: VALID_ADDRESS,
	authorPubkey: VALID_ADDRESS_2,
	score: 5,
	comment: 'Excelente estadía',
	role: 'guest',
	hashedValue: VALID_HASH,
	...overrides,
});

const mockCreateDto = (overrides: Partial<CreateReviewDto> = {}): CreateReviewDto => ({
	bookingPubkey: VALID_ADDRESS,
	authorPubkey: VALID_ADDRESS_2,
	score: 5,
	comment: 'Excelente estadía',
	...overrides,
});

const mockBooking = (overrides: Record<string, unknown> = {}) => ({
	idPda: VALID_ADDRESS,
	host: VALID_ADDRESS_3,
	guest: VALID_ADDRESS_2,
	...overrides,
});

function createMockBookingRepo() {
	return {
		findOne: vi.fn(),
	};
}

describe('ReviewsCore', () => {
	let core: ReviewsCore;
	let mockRepo: Mock<ForReviewsRepo>;
	let mockBookingRepo: ReturnType<typeof createMockBookingRepo>;

	beforeEach(() => {
		mockRepo = createMock<ForReviewsRepo>();
		mockBookingRepo = createMockBookingRepo();
		core = new ReviewsCore(mockRepo, mockBookingRepo as never);
	});

	describe('createReview', () => {
		it('debe crear una review como guest cuando el autor es guest del booking', async () => {
			const dto = mockCreateDto();
			mockBookingRepo.findOne.mockResolvedValue(mockBooking());
			mockRepo.findOne.mockResolvedValue(null);
			mockRepo.save.mockResolvedValue(mockReview());

			const result = await core.createReview(dto);

			expect(result.role).toBe('guest');
			expect(mockRepo.save).toHaveBeenCalledWith(
				expect.objectContaining({
					bookingPubkey: dto.bookingPubkey,
					authorPubkey: dto.authorPubkey,
					score: dto.score,
					comment: dto.comment,
					role: 'guest',
				}),
			);
		});

		it('debe crear una review como host cuando el autor es host del booking', async () => {
			const dto = mockCreateDto({ authorPubkey: VALID_ADDRESS_3 });
			mockBookingRepo.findOne.mockResolvedValue(mockBooking());
			mockRepo.findOne.mockResolvedValue(null);
			mockRepo.save.mockResolvedValue(
				mockReview({ authorPubkey: VALID_ADDRESS_3, role: 'host' }),
			);

			const result = await core.createReview(dto);

			expect(result.role).toBe('host');
			expect(mockRepo.save).toHaveBeenCalledWith(
				expect.objectContaining({ role: 'host' }),
			);
		});

		it('debe lanzar NotFoundException si el booking no existe', async () => {
			mockBookingRepo.findOne.mockResolvedValue(null);

			await expect(core.createReview(mockCreateDto())).rejects.toThrow(NotFoundException);
			expect(mockRepo.save).not.toHaveBeenCalled();
		});

		it('debe lanzar BadRequestException si el autor no es host ni guest', async () => {
			const dto = mockCreateDto({ authorPubkey: VALID_ADDRESS });
			mockBookingRepo.findOne.mockResolvedValue(mockBooking());

			await expect(core.createReview(dto)).rejects.toThrow(BadRequestException);
			expect(mockRepo.save).not.toHaveBeenCalled();
		});

		it('debe lanzar ConflictException si ya existe una review del mismo autor para el mismo booking', async () => {
			const dto = mockCreateDto();
			mockBookingRepo.findOne.mockResolvedValue(mockBooking());
			mockRepo.findOne.mockResolvedValue(mockReview());

			await expect(core.createReview(dto)).rejects.toThrow(ConflictException);
			expect(mockRepo.save).not.toHaveBeenCalled();
		});

		it('debe calcular el hashedValue al guardar', async () => {
			const dto = mockCreateDto();
			mockBookingRepo.findOne.mockResolvedValue(mockBooking());
			mockRepo.findOne.mockResolvedValue(null);
			mockRepo.save.mockResolvedValue(mockReview());

			const result = await core.createReview(dto);

			expect(result.hashedValue).toBeDefined();
			expect(result.hashedValue).toHaveLength(64);
		});
	});

	describe('listReviews', () => {
		it('debe delegar en el repo y retornar resultados', async () => {
			const review = mockReview();
			mockRepo.findReviews.mockResolvedValue([[review], 1]);

			const filters: ReviewFilters = { limit: 10, offset: 0 };
			const [reviews, total] = await core.listReviews(filters);

			expect(reviews).toEqual([review]);
			expect(total).toBe(1);
			expect(mockRepo.findReviews).toHaveBeenCalledWith(filters);
		});
	});

	describe('getReview', () => {
		it('debe retornar la review cuando existe', async () => {
			const review = mockReview();
			mockRepo.findOneReview.mockResolvedValue(review);

			const result = await core.getReview(1);

			expect(result).toEqual(review);
			expect(mockRepo.findOneReview).toHaveBeenCalledWith(1);
		});

		it('debe lanzar NotFoundException si la review no existe', async () => {
			mockRepo.findOneReview.mockResolvedValue(null);

			await expect(core.getReview(999)).rejects.toThrow(NotFoundException);
			expect(mockRepo.findOneReview).toHaveBeenCalledWith(999);
		});
	});
});
