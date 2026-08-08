import {
	Body,
	Controller,
	Get,
	Inject,
	Param,
	ParseIntPipe,
	Post,
	Query,
} from '@nestjs/common';
import {
	ApiBody,
	ApiOkResponse,
	ApiOperation,
	ApiParam,
	ApiQuery,
	ApiTags,
} from '@nestjs/swagger';

import {
	buildPaginatedResponse,
	buildResponse,
} from '@/src/shared/utils/buildResponse.js';
import type { ForManagingReviews } from '../../ports/drivers/ForManagingReviews.js';
import { FOR_MANAGING_REVIEWS } from '../../tokens.js';
import { CreateReviewDto } from './reviews.dtos.js';

@ApiTags('Reviews')
@Controller('reviews')
export class ReviewsController {
	constructor(
		@Inject(FOR_MANAGING_REVIEWS)
		private readonly core: ForManagingReviews,
	) {}

	@Post()
	@ApiOperation({
		summary: 'Create review',
		description:
			'Creates a review for a booking. The author must be the host or guest of the booking.',
	})
	@ApiBody({ type: CreateReviewDto })
	@ApiOkResponse({ description: 'Review created successfully' })
	async create(@Body() body: CreateReviewDto) {
		const result = await this.core.createReview(body);
		return buildResponse(result, 'Review created successfully', true);
	}

	@Get()
	@ApiOperation({
		summary: 'List reviews',
		description: 'Retrieve a paginated list of reviews with optional filters.',
	})
	@ApiOkResponse({ description: 'List of reviews' })
	@ApiQuery({
		name: 'bookingPubkey',
		required: false,
		description: 'Filter by booking PDA',
	})
	@ApiQuery({
		name: 'authorPubkey',
		required: false,
		description: 'Filter by author wallet address',
	})
	@ApiQuery({
		name: 'role',
		required: false,
		description: "Filter by role ('host' | 'guest')",
	})
	@ApiQuery({
		name: 'limit',
		required: false,
		description: 'Number of reviews to return (default: 10)',
		example: 10,
	})
	@ApiQuery({
		name: 'offset',
		required: false,
		description: 'Number of reviews to skip (default: 0)',
		example: 0,
	})
	async list(
		@Query('bookingPubkey') bookingPubkey?: string,
		@Query('authorPubkey') authorPubkey?: string,
		@Query('role') role?: string,
		@Query('limit', new ParseIntPipe({ optional: true })) limit?: number,
		@Query('offset', new ParseIntPipe({ optional: true })) offset?: number,
	) {
		const safeLimit = limit !== undefined && limit > 0 ? Math.min(limit, 100) : 10;
		const safeOffset = offset !== undefined && offset >= 0 ? offset : 0;

		const [reviews, total] = await this.core.listReviews({
			bookingPubkey,
			authorPubkey,
			role: role as 'host' | 'guest' | undefined,
			limit: safeLimit,
			offset: safeOffset,
		});

		return buildPaginatedResponse(reviews, 'Reviews retrieved successfully', true, {
			limit: safeLimit,
			skip: safeOffset,
			total,
		});
	}

	@Get(':id')
	@ApiOperation({
		summary: 'Get review by ID',
		description: 'Retrieve a single review by its numeric ID.',
	})
	@ApiParam({
		name: 'id',
		description: 'Review ID',
		example: 1,
	})
	@ApiOkResponse({ description: 'Review found' })
	async getOne(@Param('id', ParseIntPipe) id: number) {
		const review = await this.core.getReview(id);
		return buildResponse(review, 'Review retrieved successfully', true);
	}
}
