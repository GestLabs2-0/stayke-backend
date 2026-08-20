import { BadRequestException } from '@nestjs/common';

import { BookingStatus } from '@GestLabs2-0/stayke-escrow';
import { ReviewsController } from '@/src/reviewService/adapters/drivers/reviews.controller.js';
import type { Review } from '@/src/reviewService/app/schemas/Review.js';
import type { ForManagingReviews } from '@/src/reviewService/ports/drivers/ForManagingReviews.js';
import type { User } from '@/src/usersService/app/schemas/User.js';
import { createMock, Mock } from '@/tests/utils/mock.js';

const REVIEWER = 'GAk7zcuMHh8XkHSFdWtt4vtiJZPp8MYadiET9KmEvixi';
const USER = '2qQusCyYK6Lv8wR2hi3ZNEEJgcTZnKYWo5kDMAZ61Aqj';
const BOOKING = '7W9MyBTn3xHvhXJLhCPGUxHcCQ1JfHXq8tF9yKw7aBm4';
const PROPERTY = '5XNqDyC9S94Q5fHqeWx2FhzKf3sDZqY2uRMwWGvGkQc1';

const baseBody = {
	userPda: USER,
	bookingPda: BOOKING,
	propertyPda: PROPERTY,
	isHostReview: false,
	score: 5,
	comment: 'Excelente estadía',
};

const mockReview = (overrides: Partial<Review> = {}): Review => ({
	...baseBody,
	reviewerPda: REVIEWER,
	...overrides,
});

const currentUser = { owner: REVIEWER } as User;

describe('ReviewsController', () => {
	let controller: ReviewsController;
	let mockCore: Mock<ForManagingReviews>;

	beforeEach(() => {
		mockCore = createMock<ForManagingReviews>();
		controller = new ReviewsController(mockCore);
	});

	describe('list', () => {
		it('debe llamar a core.listReviews con filtros vacíos y paginación por defecto', async () => {
			mockCore.listReviews.mockResolvedValue([[], 0]);

			await controller.list();

			expect(mockCore.listReviews).toHaveBeenCalledWith(
				{
					userPda: undefined,
					bookingPda: undefined,
					propertyPda: undefined,
					reviewerPda: undefined,
					score: undefined,
				},
				10,
				0,
			);
		});

		it('debe clampiar limit a 100 si excede el máximo', async () => {
			mockCore.listReviews.mockResolvedValue([[], 0]);

			await controller.list(
				undefined,
				undefined,
				undefined,
				undefined,
				undefined,
				500,
				0,
			);

			const [filters, limit] = mockCore.listReviews.mock.calls[0];
			expect(limit).toBe(100);
			expect(filters).toEqual(
				expect.objectContaining({
					score: undefined,
				}),
			);
		});

		it('debe usar 10 como limit por defecto si es <= 0', async () => {
			mockCore.listReviews.mockResolvedValue([[], 0]);

			await controller.list(undefined, undefined, undefined, undefined, undefined, -5, 0);

			expect(mockCore.listReviews.mock.calls[0][1]).toBe(10);
		});

		it('debe usar 0 como offset por defecto si es negativo', async () => {
			mockCore.listReviews.mockResolvedValue([[], 0]);

			await controller.list(
				undefined,
				undefined,
				undefined,
				undefined,
				undefined,
				10,
				-10,
			);

			expect(mockCore.listReviews.mock.calls[0][2]).toBe(0);
		});

		it('debe pasar todos los filtros al core', async () => {
			mockCore.listReviews.mockResolvedValue([[], 0]);

			await controller.list(USER, BOOKING, PROPERTY, REVIEWER, 4, 5, 10);

			expect(mockCore.listReviews).toHaveBeenCalledWith(
				{
					userPda: USER,
					bookingPda: BOOKING,
					propertyPda: PROPERTY,
					reviewerPda: REVIEWER,
					score: 4,
				},
				5,
				10,
			);
		});

		it('debe lanzar BadRequestException si una address es inválida', async () => {
			await expect(controller.list('invalid-address')).rejects.toThrow(
				BadRequestException,
			);

			expect(mockCore.listReviews).not.toHaveBeenCalled();
		});

		it('debe lanzar BadRequestException si el score está fuera de rango', async () => {
			await expect(
				controller.list(undefined, undefined, undefined, undefined, 9),
			).rejects.toThrow(BadRequestException);

			expect(mockCore.listReviews).not.toHaveBeenCalled();
		});

		it('debe retornar respuesta paginada con la estructura correcta', async () => {
			const review = {
				...baseBody,
				reviewerPda: REVIEWER,
				id: 1,
				user: {
					owner: USER,
					name: 'Ana',
					lastName: 'Gómez',
					userProfile: USER,
					reputation: USER,
				},
				reviewer: {
					owner: REVIEWER,
					name: 'Luis',
					lastName: 'Perez',
					userProfile: REVIEWER,
					reputation: REVIEWER,
				},
				property: {
					pda: PROPERTY,
					title: 'Casa en la playa',
					city: 'Mar del Plata',
					countryCode: 'AR',
				},
				booking: {
					idPda: BOOKING,
					totalPrice: 100,
					status: BookingStatus.Completed,
				},
			};
			mockCore.listReviews.mockResolvedValue([[review], 1]);

			const result = await controller.list();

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

	describe('create', () => {
		it('debe inyectar reviewerPda desde el usuario autenticado y llamar a core.createReview', async () => {
			const saved = mockReview({ id: 1 });
			mockCore.createReview.mockResolvedValue(saved);

			const result = await controller.create(currentUser, baseBody as never);

			expect(mockCore.createReview).toHaveBeenCalledWith({
				...baseBody,
				reviewerPda: REVIEWER,
			});
			expect(result).toEqual({
				data: saved,
				message: 'Review created successfully',
				status: true,
			});
		});

		it('debe propagar errores del core', async () => {
			const error = new Error('repo failure');
			mockCore.createReview.mockRejectedValue(error);

			await expect(controller.create(currentUser, baseBody as never)).rejects.toThrow(
				'repo failure',
			);
		});
	});
});
