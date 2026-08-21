import {
	BadRequestException,
	Body,
	Controller,
	Get,
	Inject,
	ParseIntPipe,
	Post,
	Query,
	UseGuards,
} from '@nestjs/common';
import { ApiBody, ApiOkResponse, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';
import { ZodError } from 'zod';

import { CurrentUser } from '@/src/shared/decorators/currentUser.decorator.js';
import { JwtAuthDynamicGuard } from '@/src/shared/guards/jwtAuthDynamic.guard.js';
import {
	buildPaginatedResponse,
	buildResponse,
} from '@/src/shared/utils/buildResponse.js';
import type { User } from '@/src/usersService/app/schemas/User.js';
import { ReviewFiltersSchema } from '../../app/schemas/ReviewFilters.js';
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

	@Get()
	@ApiOperation({
		summary: 'List reviews',
		description: 'Get reviews with optional filters and pagination.',
	})
	@ApiOkResponse({ description: 'List of reviews' })
	@ApiQuery({
		name: 'userPda',
		required: false,
		description: 'The wallet address of the reviewed user',
	})
	@ApiQuery({
		name: 'bookingPda',
		required: false,
		description: 'The booking PDA that originated the review',
	})
	@ApiQuery({
		name: 'propertyPda',
		required: false,
		description: 'The property PDA that received the review',
	})
	@ApiQuery({
		name: 'reviewerPda',
		required: false,
		description: 'The wallet address of the reviewer',
	})
	@ApiQuery({
		name: 'score',
		required: false,
		description: 'Filter by score (1-5)',
		example: 5,
	})
	@ApiQuery({
		name: 'limit',
		required: false,
		description: 'Results per page (default: 10, max: 100)',
		example: 10,
	})
	@ApiQuery({
		name: 'offset',
		required: false,
		description: 'Number of results to skip (default: 0)',
		example: 0,
	})
	async list(
		@Query('userPda') userPda?: string,
		@Query('bookingPda') bookingPda?: string,
		@Query('propertyPda') propertyPda?: string,
		@Query('reviewerPda') reviewerPda?: string,
		@Query('score', new ParseIntPipe({ optional: true })) score?: number,
		@Query('limit', new ParseIntPipe({ optional: true })) limit?: number,
		@Query('offset', new ParseIntPipe({ optional: true })) offset?: number,
	) {
		const safeLimit = limit !== undefined && limit > 0 ? Math.min(limit, 100) : 10;
		const safeOffset = offset !== undefined && offset >= 0 ? offset : 0;

		const filters = (() => {
			try {
				return ReviewFiltersSchema.parse({
					userPda,
					bookingPda,
					propertyPda,
					reviewerPda,
					score,
				});
			} catch (err) {
				if (err instanceof ZodError) {
					throw new BadRequestException(err.message);
				}
				throw err;
			}
		})();

		const [reviews, total] = await this.core.listReviews(filters, safeLimit, safeOffset);

		return buildPaginatedResponse(reviews, 'Reviews retrieved successfully', true, {
			limit: safeLimit,
			skip: safeOffset,
			total,
		});
	}

	@Post()
	@ApiOperation({
		summary: 'Create review',
		description: 'Creates a new review for a booking.',
	})
	@ApiBody({ type: CreateReviewDto })
	@ApiOkResponse({ description: 'Review created successfully' })
	@UseGuards(JwtAuthDynamicGuard)
	async create(@CurrentUser() reviewer: User, @Body() body: CreateReviewDto) {
		const result = await this.core.createReview({
			...body,
			reviewerPda: reviewer.owner,
		});
		return buildResponse(result, 'Review created successfully', true);
	}
}
