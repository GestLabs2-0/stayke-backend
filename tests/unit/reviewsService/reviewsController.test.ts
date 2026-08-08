import { NotFoundException } from '@nestjs/common';

import { ReviewsController } from '@/src/reviewsService/adapters/drivers/ReviewsController.js';
import type { Review } from '@/src/reviewsService/app/schemas/Review.js';
import type { ForManagingReviews } from '@/src/reviewsService/ports/drivers/ForManagingReviews.js';
import { createMock, Mock } from '@/tests/utils/mock.js';

const VALID_ADDRESS = 'GAk7zcuMHh8XkHSFdWtt4vtiJZPp8MYadiET9KmEvixi';
const VALID_ADDRESS_2 = '2qQusCyYK6Lv8wR2hi3ZNEEJgcTZnKYWo5kDMAZ61Aqj';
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

describe('ReviewsController', () => {
	let controller: ReviewsController;
	let mockCore: Mock<ForManagingReviews>;

	beforeEach(() => {
		mockCore = createMock<ForManagingReviews>();
		controller = new ReviewsController(mockCore);
	});

	describe('create', () => {
		it('debe llamar a core.createReview y retornar la review creada', async () => {
			const review = mockReview();
			mockCore.createReview.mockResolvedValue(review);

			const body = {
				bookingPubkey: VALID_ADDRESS,
				authorPubkey: VALID_ADDRESS_2,
				score: 5,
				comment: 'Excelente estadía',
			};

			const result = await controller.create(body);

			expect(mockCore.createReview).toHaveBeenCalledWith(body);
			expect(result).toEqual({
				data: review,
				message: 'Review created successfully',
				status: true,
			});
		});

		it('debe propagar errores del core', async () => {
			const error = new NotFoundException('Booking not found');
			mockCore.createReview.mockRejectedValue(error);

			await expect(
				controller.create({
					bookingPubkey: VALID_ADDRESS,
					authorPubkey: VALID_ADDRESS_2,
					score: 5,
					comment: 'test',
				}),
			).rejects.toThrow(NotFoundException);
		});
	});

	describe('list', () => {
		it('debe usar límites por defecto cuando no se proveen', async () => {
			mockCore.listReviews.mockResolvedValue([[], 0]);

			await controller.list();

			expect(mockCore.listReviews).toHaveBeenCalledWith({
				bookingPubkey: undefined,
				authorPubkey: undefined,
				role: undefined,
				limit: 10,
				offset: 0,
			});
		});

		it('debe clampear limit a 100 si excede el máximo', async () => {
			mockCore.listReviews.mockResolvedValue([[], 0]);

			await controller.list(undefined, undefined, undefined, 500, 0);

			expect(mockCore.listReviews).toHaveBeenCalledWith(
				expect.objectContaining({ limit: 100 }),
			);
		});

		it('debe usar 10 como limit por defecto si es <= 0', async () => {
			mockCore.listReviews.mockResolvedValue([[], 0]);

			await controller.list(undefined, undefined, undefined, -5, 0);

			expect(mockCore.listReviews).toHaveBeenCalledWith(
				expect.objectContaining({ limit: 10 }),
			);
		});

		it('debe usar 0 como offset por defecto si es negativo', async () => {
			mockCore.listReviews.mockResolvedValue([[], 0]);

			await controller.list(undefined, undefined, undefined, 10, -10);

			expect(mockCore.listReviews).toHaveBeenCalledWith(
				expect.objectContaining({ offset: 0 }),
			);
		});

		it('debe pasar todos los filtros al core', async () => {
			mockCore.listReviews.mockResolvedValue([[], 0]);

			await controller.list(VALID_ADDRESS, VALID_ADDRESS_2, 'host', 5, 10);

			expect(mockCore.listReviews).toHaveBeenCalledWith({
				bookingPubkey: VALID_ADDRESS,
				authorPubkey: VALID_ADDRESS_2,
				role: 'host',
				limit: 5,
				offset: 10,
			});
		});

		it('debe retornar respuesta paginada con la estructura correcta', async () => {
			const review = mockReview();
			mockCore.listReviews.mockResolvedValue([[review], 1]);

			const result = await controller.list(undefined, undefined, undefined, 10, 0);

			expect(result).toEqual({
				data: [review],
				message: 'Reviews retrieved successfully',
				status: true,
				meta: {
					total: 1,
					totalPages: 1,
					page: 1,
					limit: 10,
					hasPreviousPage: false,
					hasNextPage: false,
				},
			});
		});
	});

	describe('getOne', () => {
		it('debe llamar a core.getReview y retornar la review', async () => {
			const review = mockReview();
			mockCore.getReview.mockResolvedValue(review);

			const result = await controller.getOne(1);

			expect(mockCore.getReview).toHaveBeenCalledWith(1);
			expect(result).toEqual({
				data: review,
				message: 'Review retrieved successfully',
				status: true,
			});
		});

		it('debe propagar errores del core', async () => {
			const error = new NotFoundException('Review not found');
			mockCore.getReview.mockRejectedValue(error);

			await expect(controller.getOne(999)).rejects.toThrow(NotFoundException);
			expect(mockCore.getReview).toHaveBeenCalledWith(999);
		});
	});
});
