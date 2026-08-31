import {
	BadRequestException,
	Body,
	Controller,
	Get,
	Inject,
	Param,
	ParseBoolPipe,
	ParseFloatPipe,
	ParseIntPipe,
	Post,
	Put,
	Query,
	UseGuards,
} from '@nestjs/common';
import {
	ApiBody,
	ApiConsumes,
	ApiOkResponse,
	ApiOperation,
	ApiParam,
	ApiQuery,
	ApiTags,
} from '@nestjs/swagger';
import type { Address } from '@solana/kit';
import { ZodError } from 'zod';

import { CurrentUser } from '@/shared/decorators/currentUser.decorator.js';
import { JwtAuthDynamicGuard } from '@/src/shared/guards/jwtAuthDynamic.guard.js';
import { ParseSolAddrPipe } from '@/src/shared/pipes/ParseSolAddr.pipe.js';
import {
	buildPaginatedResponse,
	buildResponse,
} from '@/src/shared/utils/buildResponse.js';
import type { User } from '../../../usersService/app/schemas/User.js';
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
	@UseGuards(JwtAuthDynamicGuard)
	@ApiOperation({
		summary: 'Create property',
		description: 'Creates a new property listing for the authenticated host.',
	})
	@ApiBody({ type: CreatePropertyDto })
	@ApiConsumes('multipart/form-data')
	@ApiOkResponse({ description: 'Property created successfully' })
	async create(@Body() body: CreatePropertyDto, @CurrentUser() user: User) {
		const result = await this.core.createProperty({
			...body,
			hostId: user.owner,
		});
		return buildResponse(result, 'Property created successfully', true);
	}

	@Get()
	@ApiOperation({
		summary: 'Filter properties',
		description: 'Search published properties with filters and pagination.',
	})
	@ApiOkResponse({ description: 'Filtered list of properties' })
	@ApiQuery({
		name: 'hostId',
		required: false,
		description: 'Owner (host) Solana address',
	})
	@ApiQuery({
		name: 'isActive',
		required: false,
		description: 'Filter by active status (default: true)',
	})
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
	@ApiQuery({
		name: 'lat',
		required: false,
		description: 'Latitude to start looking',
	})
	@ApiQuery({
		name: 'long',
		required: false,
		description: 'Longitude to start looking',
	})
	@ApiQuery({
		name: 'latEnd',
		required: false,
		description: 'Latitude to end looking',
	})
	@ApiQuery({
		name: 'longEnd',
		required: false,
		description: 'Longitude to end looking',
	})
	async filter(
		@Query('hostId') hostId?: string,
		@Query('isActive', new ParseBoolPipe({ optional: true }))
		isActive?: boolean,
		@Query('location') location?: string,
		@Query('checkIn') checkIn?: string,
		@Query('checkOut') checkOut?: string,
		@Query('guests', new ParseIntPipe({ optional: true })) guests?: number,
		@Query('minPrice', new ParseIntPipe({ optional: true })) minPrice?: number,
		@Query('maxPrice', new ParseIntPipe({ optional: true })) maxPrice?: number,
		@Query('page', new ParseIntPipe({ optional: true })) page?: number,
		@Query('limit', new ParseIntPipe({ optional: true })) limit?: number,
		@Query('lat', new ParseFloatPipe({ optional: true })) lat?: number,
		@Query('long', new ParseFloatPipe({ optional: true })) long?: number,
		@Query('latEnd', new ParseFloatPipe({ optional: true })) latEnd?: number,
		@Query('longEnd', new ParseFloatPipe({ optional: true })) longEnd?: number,
	) {
		const safeLimit = limit && limit > 0 ? Math.min(limit, 100) : 10;
		const safePage = page && page > 0 ? page : 1;
		const offset = (safePage - 1) * safeLimit;

		const filters = (() => {
			try {
				return PropertyFiltersSchema.parse({
					hostId,
					isActive,
					location,
					checkIn,
					checkOut,
					guests,
					minPrice,
					maxPrice,
					lat,
					long,
					latEnd,
					longEnd,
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

	@Put(':id')
	@UseGuards(JwtAuthDynamicGuard)
	@ApiOperation({
		summary: 'Edit property',
		description:
			'Updates an existing property listing. All fields except hostId are editable.',
	})
	@ApiParam({ name: 'id', description: 'Property ID', example: 1 })
	@ApiBody({ type: EditPropertyDto })
	@ApiConsumes('multipart/form-data')
	@ApiOkResponse({ description: 'Property updated successfully' })
	async edit(@Param('id', ParseIntPipe) id: number, @Body() body: EditPropertyDto) {
		const result = await this.core.editProperty(id, body as EditPropertyData);
		return buildResponse(result, 'Property updated successfully', true);
	}

	@Get(':idPda')
	@ApiOperation({
		summary: 'Get property by idPda',
		description: 'Returns all data related to a property by its on-chain PDA identifier.',
	})
	@ApiParam({
		name: 'idPda',
		description: "The property's on-chain PDA (44-character base58 string)",
		example: '9fYLFVoVqwH37C3dyPi6cpeobfbQ2jtLpN5HgAYDDdkm',
	})
	@ApiOkResponse({ description: 'Property found' })
	async getOne(
		@Param('idPda', new ParseSolAddrPipe('Address de propiedad no es valida'))
		idPda: Address,
	) {
		const property = await this.core.getProperty(idPda);
		return buildResponse(property, 'Property retrieved successfully', true);
	}
}
