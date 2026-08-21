import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { type FindOptionsWhere, Repository } from 'typeorm';

import type { Review, ReviewWithRelations } from '../../app/schemas/Review.js';
import type { ReviewFilters } from '../../app/schemas/ReviewFilters.js';
import { Reviews } from '../../entities/reviews.entity.js';
import type { ForRepoReviews } from '../../ports/drivens/ForRepoReviews.js';

@Injectable()
export class RepoReviews implements ForRepoReviews {
	constructor(
		@InjectRepository(Reviews)
		private readonly repo: Repository<Reviews>,
	) {}

	create(review: Review): Promise<Review> {
		const entity = Object.assign(new Reviews(), review);
		return this.repo.save(entity);
	}

	list(
		filters: ReviewFilters,
		limit?: number,
		offset?: number,
	): Promise<[ReviewWithRelations[], number]> {
		const where: FindOptionsWhere<Reviews> = {};

		if (filters.userPda) {
			where.userPda = filters.userPda;
		}
		if (filters.bookingPda) {
			where.bookingPda = filters.bookingPda;
		}
		if (filters.propertyPda) {
			where.propertyPda = filters.propertyPda;
		}
		if (filters.reviewerPda) {
			where.reviewerPda = filters.reviewerPda;
		}
		if (filters.score !== undefined) {
			where.score = filters.score;
		}

		return this.repo.findAndCount({
			where,
			take: limit ?? 10,
			skip: offset ?? 0,
			relations: ['user', 'reviewer', 'property', 'booking'],
			select: {
				score: true,
				comment: true,
				id: true,
				userPda: true,
				bookingPda: true,
				propertyPda: true,
				reviewerPda: true,
				isHostReview: true,
				user: {
					owner: true,
					name: true,
					lastName: true,
					userProfile: true,
					reputation: true,
				},
				reviewer: {
					owner: true,
					name: true,
					lastName: true,
					userProfile: true,
					reputation: true,
				},
				property: {
					pda: true,
					title: true,
					city: true,
					countryCode: true,
				},
				booking: {
					idPda: true,
					totalPrice: true,
					status: true,
				},
			},
		});
	}
}
