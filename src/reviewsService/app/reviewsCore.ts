import { createHash } from 'node:crypto';

import {
	BadRequestException,
	ConflictException,
	NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import type { Repository } from 'typeorm';

import { Booking as BookingEntity } from '@/src/bookingsService/entities/bookings.entity.js';
import type { ForReviewsRepo } from '../ports/drivens/ForReviewsRepo.js';
import type { ForManagingReviews } from '../ports/drivers/ForManagingReviews.js';
import type { CreateReviewDto } from './schemas/CreateReview.js';
import type { Review } from './schemas/Review.js';
import type { ReviewFilters } from './schemas/ReviewFilters.js';

export class ReviewsCore implements ForManagingReviews {
	constructor(
		private readonly repo: ForReviewsRepo,
		private readonly bookingRepo: Repository<BookingEntity>,
	) {}

	async createReview(dto: CreateReviewDto): Promise<Review> {
		const booking = await this.bookingRepo.findOne({
			where: { idPda: dto.bookingPubkey },
		});
		if (!booking) {
			throw new NotFoundException(`Booking ${dto.bookingPubkey} not found`);
		}

		const isHost = booking.host === dto.authorPubkey;
		const isGuest = booking.guest === dto.authorPubkey;
		if (!isHost && !isGuest) {
			throw new BadRequestException('Author is not the host or guest of this booking');
		}

		const role = isHost ? 'host' : 'guest';

		const existing = await this.repo.findOne({
			bookingPubkey: dto.bookingPubkey,
			authorPubkey: dto.authorPubkey,
		});
		if (existing) {
			throw new ConflictException('Review already exists for this booking and author');
		}

		const hashedValue = this.hash({ ...dto, role } as Review);

		return this.repo.save({ ...dto, role, hashedValue });
	}

	listReviews(filters: ReviewFilters): Promise<[Review[], number]> {
		return this.repo.findReviews(filters);
	}

	async getReview(id: number): Promise<Review> {
		const review = await this.repo.findOneReview(id);
		if (!review) {
			throw new NotFoundException(`Review with id ${id} not found`);
		}
		return review;
	}

	private hash(data: Review): string {
		const { id: _, hashedValue: __, ...payload } = data;
		const canonical = JSON.stringify(payload, Object.keys(payload).sort());
		return createHash('sha256').update(canonical).digest('hex');
	}
}
