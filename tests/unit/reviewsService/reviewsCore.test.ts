import { ReviewsCore } from '@/src/reviewService/app/reviewsCore.js';
import type {
	Review,
	ReviewWithRelations,
} from '@/src/reviewService/app/schemas/Review.js';
import type { ForRepoReviews } from '@/src/reviewService/ports/drivens/ForRepoReviews.js';
import { createMock, Mock } from '@/tests/utils/mock.js';

const REVIEWER = 'GAk7zcuMHh8XkHSFdWtt4vtiJZPp8MYadiET9KmEvixi';
const USER = '2qQusCyYK6Lv8wR2hi3ZNEEJgcTZnKYWo5kDMAZ61Aqj';
const BOOKING = '7W9MyBTn3xHvhXJLhCPGUxHcCQ1JfHXq8tF9yKw7aBm4';
const PROPERTY = '5XNqDyC9S94Q5fHqeWx2FhzKf3sDZqY2uRMwWGvGkQc1';

const baseReview = {
	userPda: USER,
	bookingPda: BOOKING,
	propertyPda: PROPERTY,
	reviewerPda: REVIEWER,
	isHostReview: false,
	score: 5,
	comment: 'Excelente estadía',
};

const mockReview = (overrides: Partial<Review> = {}): Review => ({
	...baseReview,
	...overrides,
});

const userProjection = {
	owner: USER,
	name: 'Ana',
	lastName: 'Gómez',
	userProfile: USER,
	reputation: USER,
};

const reviewerProjection = {
	owner: REVIEWER,
	name: 'Luis',
	lastName: 'Perez',
	userProfile: REVIEWER,
	reputation: REVIEWER,
};

const propertyProjection = {
	pda: PROPERTY,
	title: 'Casa en la playa',
	city: 'Mar del Plata',
	countryCode: 'AR',
};

const bookingProjection = {
	idPda: BOOKING,
	totalPrice: 100,
	status: 'Completed',
};

const mockReviewWithRelations = (
	overrides: Partial<ReviewWithRelations> = {},
): ReviewWithRelations =>
	({
		...baseReview,
		id: 1,
		user: userProjection,
		reviewer: reviewerProjection,
		property: propertyProjection,
		booking: bookingProjection,
		...overrides,
	}) as ReviewWithRelations;

describe('ReviewsCore', () => {
	let core: ReviewsCore;
	let mockRepo: Mock<ForRepoReviews>;

	beforeEach(() => {
		mockRepo = createMock<ForRepoReviews>();
		core = new ReviewsCore(mockRepo);
	});

	describe('createReview', () => {
		it('debe delegar en repo.create con la data recibida', async () => {
			mockRepo.create.mockResolvedValue(mockReview());

			const result = await core.createReview(baseReview);

			expect(result).toEqual(mockReview());
			expect(mockRepo.create).toHaveBeenCalledWith(baseReview);
		});

		it('debe propagar la review creada por el repo', async () => {
			const saved = mockReview({ id: 7, isHostReview: true });
			mockRepo.create.mockResolvedValue(saved);

			const result = await core.createReview(baseReview);

			expect(result).toMatchObject({ id: 7, isHostReview: true });
		});
	});

	describe('listReviews', () => {
		it('debe delegar en repo.list con filtros y paginación', async () => {
			const filters = { score: 5 };
			const review = mockReviewWithRelations();
			mockRepo.list.mockResolvedValue([[review], 1]);

			const [reviews, total] = await core.listReviews(filters, 10, 0);

			expect(reviews).toEqual([review]);
			expect(total).toBe(1);
			expect(mockRepo.list).toHaveBeenCalledWith(filters, 10, 0);
		});

		it('debe pasar limit y offset por defecto cuando no se envían', async () => {
			mockRepo.list.mockResolvedValue([[], 0]);

			await core.listReviews({});

			expect(mockRepo.list).toHaveBeenCalledWith({}, undefined, undefined);
		});

		it('debe propagar el total del repo', async () => {
			mockRepo.list.mockResolvedValue([[mockReviewWithRelations()], 42]);

			const [, total] = await core.listReviews({}, 5, 10);

			expect(total).toBe(42);
		});
	});
});
