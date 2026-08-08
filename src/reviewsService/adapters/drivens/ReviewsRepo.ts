import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import type { FindOptionsWhere, Repository } from 'typeorm';

import type { Review } from '../../app/schemas/Review.js';
import type { ReviewFilters } from '../../app/schemas/ReviewFilters.js';
import { Review as ReviewEntity } from '../../entities/review.entity.js';
import type { ForReviewsRepo } from '../../ports/drivens/ForReviewsRepo.js';

@Injectable()
export class ReviewsRepo implements ForReviewsRepo {
	constructor(
		@InjectRepository(ReviewEntity)
		private readonly repo: Repository<ReviewEntity>,
	) {}

	save(data: Review): Promise<Review> {
		const entity = Object.assign(new ReviewEntity(), data);
		return this.repo.save(entity);
	}

	findReviews(filters: ReviewFilters): Promise<[Review[], number]> {
		const where: FindOptionsWhere<ReviewEntity> = {};

		if (filters.bookingPubkey) where.bookingPubkey = filters.bookingPubkey;
		if (filters.authorPubkey) where.authorPubkey = filters.authorPubkey;
		if (filters.role) where.role = filters.role;

		return this.repo.findAndCount({
			where,
			take: filters.limit ?? 10,
			skip: filters.offset ?? 0,
		});
	}

	findOneReview(id: number): Promise<Review | null> {
		return this.repo.findOne({ where: { id } });
	}

	findOne(criteria: Partial<Review>): Promise<Review | null> {
		const where = Object.entries(criteria).map(([key, value]) => ({
			[key]: value,
		}));
		return this.repo.findOne({ where });
	}
}
