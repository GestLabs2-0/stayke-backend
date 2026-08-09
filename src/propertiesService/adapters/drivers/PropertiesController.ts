import {
	BadRequestException,
	Body,
	Controller,
	Get,
	Inject,
	Param,
	ParseIntPipe,
	Post,
	Put,
	Query,
	UseGuards,
} from '@nestjs/common';
import {
	ApiBody,
	ApiOkResponse,
	ApiOperation,
	ApiParam,
	ApiQuery,
	ApiTags,
} from '@nestjs/swagger';
import { seconds, Throttle } from '@nestjs/throttler';
import { ZodError } from 'zod';

import { CurrentUser } from '@/shared/decorators/currentUser.decorator.js';
import { JwtAuthGuard } from '@/shared/guards/jwtAuth.guard.js';
import {
	buildPaginatedResponse,
	buildResponse,
} from '@/src/shared/utils/buildResponse.js';
import type { CreatePropertyDto as CreatePropertyData } from '../../app/schemas/CreateProperty.js';
import type { EditPropertyDto as EditPropertyData } from '../../app/schemas/EditProperty.js';
import { PropertyFiltersSchema } from '../../app/schemas/PropertyFilters.js';
import type { ForManagingProperties } from '../../ports/drivers/ForManagingProperties.js';
import { FOR_MANAGING_PROPERTIES } from '../../tokens.js';
import { CreatePropertyDto, EditPropertyDto } from './properties.dtos.js';

@ApiTags('Properties')
@Controller('properties')
export class PropertiesController {
	constructor(
		@Inject(FOR_MANAGING_PROPERTIES)
		private readonly core: ForManagingProperties,
	) {}

	@Post()
	@UseGuards(JwtAuthGuard)
	@Throttle({ default: { limit: 10, ttl: seconds(60) } })
	@ApiOperation({
		summary: 'Create property',
		description: 'Creates a new property listing for the authenticated host.',
	})
	@ApiBody({ type: CreatePropertyDto })
	@ApiOkResponse({ description: 'Property created successfully' })
	async create(
		@Body() body: CreatePropertyDto,
		@CurrentUser() user: { address: string },
	) {
		const result = await this.core.createProperty({
			...body,
			hostId: user.address,
		} as CreatePropertyData);
		return buildResponse(result, 'Property created successfully', true);
	}

	@Put(':id')
	@UseGuards(JwtAuthGuard)
	@Throttle({ default: { limit: 10, ttl: seconds(60) } })
	@ApiOperation({
		summary: 'Edit property',
		description:
			'Updates an existing property listing. All fields except hostId are editable.',
	})
	@ApiParam({ name: 'id', description: 'Property ID', example: 1 })
	@ApiBody({ type: EditPropertyDto })
	@ApiOkResponse({ description: 'Property updated successfully' })
	async edit(@Param('id', ParseIntPipe) id: number, @Body() body: EditPropertyDto) {
		const result = await this.core.editProperty(id, body as EditPropertyData);
		return buildResponse(result, 'Property updated successfully', true);
	}

	@Get()
	@Throttle({ default: { limit: 100, ttl: seconds(60) } })
	@ApiOperation({
		summary: 'List all properties',
		description: 'Retrieve a paginated list of all published properties.',
	})
	@ApiOkResponse({ description: 'List of properties' })
	@ApiQuery({
		name: 'limit',
		required: false,
		description: 'Number of properties to return (default: 10)',
		example: 10,
	})
	@ApiQuery({
		name: 'offset',
		required: false,
		description: 'Number of properties to skip (default: 0)',
		example: 0,
	})
	async list(
		@Query('limit', new ParseIntPipe({ optional: true })) limit?: number,
		@Query('offset', new ParseIntPipe({ optional: true })) offset?: number,
	) {
		const safeLimit = limit !== undefined && limit > 0 ? Math.min(limit, 100) : 10;
		const safeOffset = offset !== undefined && offset >= 0 ? offset : 0;

		const [properties, total] = await this.core.listProperties(safeLimit, safeOffset);
		return buildPaginatedResponse(properties, 'Properties retrieved successfully', true, {
			limit: safeLimit,
			skip: safeOffset,
			total,
		});
	}

	@Get('filter')
	@Throttle({ default: { limit: 30, ttl: seconds(60) } })
	@ApiOperation({
		summary: 'Filter properties',
		description: 'Search published properties with filters and pagination.',
	})
	@ApiOkResponse({ description: 'Filtered list of properties' })
	@ApiQuery({
		name: 'location',
		required: false,
		description: 'City name (partial match)',
	})
	@ApiQuery({
		name: 'checkIn',
		required: false,
		description: 'Check-in time (HH:MM)',
		example: '14:00',
	})
	@ApiQuery({
		name: 'checkOut',
		required: false,
		description: 'Check-out time (HH:MM)',
		example: '11:00',
	})
	@ApiQuery({
		name: 'guests',
		required: false,
		description: 'Minimum guest capacity',
	})
	@ApiQuery({
		name: 'minPrice',
		required: false,
		description: 'Minimum price per night',
	})
	@ApiQuery({
		name: 'maxPrice',
		required: false,
		description: 'Maximum price per night',
	})
	@ApiQuery({
		name: 'page',
		required: false,
		description: 'Page number (default: 1)',
		example: 1,
	})
	@ApiQuery({
		name: 'limit',
		required: false,
		description: 'Results per page (default: 10, max: 100)',
		example: 10,
	})
	async filter(
		@Query('location') location?: string,
		@Query('checkIn') checkIn?: string,
		@Query('checkOut') checkOut?: string,
		@Query('guests', new ParseIntPipe({ optional: true })) guests?: number,
		@Query('minPrice', new ParseIntPipe({ optional: true })) minPrice?: number,
		@Query('maxPrice', new ParseIntPipe({ optional: true })) maxPrice?: number,
		@Query('page', new ParseIntPipe({ optional: true })) page?: number,
		@Query('limit', new ParseIntPipe({ optional: true })) limit?: number,
	) {
		const safeLimit = limit && limit > 0 ? Math.min(limit, 100) : 10;
		const safePage = page && page > 0 ? page : 1;
		const offset = (safePage - 1) * safeLimit;

		const filters = (() => {
			try {
				return PropertyFiltersSchema.parse({
					location,
					checkIn,
					checkOut,
					guests,
					minPrice,
					maxPrice,
				});
			} catch (err) {
				if (err instanceof ZodError) {
					throw new BadRequestException(err.message);
				}
				throw err;
			}
		})();

		const [properties, total] = await this.core.filterProperties(
			filters,
			safeLimit,
			offset,
		);

		return buildPaginatedResponse(properties, 'Properties retrieved successfully', true, {
			limit: safeLimit,
			skip: offset,
			total,
		});
	}

	@Get(':id')
	@Throttle({ default: { limit: 100, ttl: seconds(60) } })
	@ApiOperation({
		summary: 'Get property detail',
		description:
			'Retrieve full detail of a single property by ID, including the public image URL.',
	})
	@ApiParam({ name: 'id', description: 'Property ID', example: 1 })
	@ApiOkResponse({ description: 'Property detail retrieved successfully' })
	async getById(@Param('id', ParseIntPipe) id: number) {
		const result = await this.core.getProperty(id);
		return buildResponse(result, 'Property retrieved successfully', true);
	}
}
