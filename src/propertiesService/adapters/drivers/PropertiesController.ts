import {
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
	ApiConsumes,
	ApiOkResponse,
	ApiOperation,
	ApiParam,
	ApiQuery,
	ApiTags,
} from '@nestjs/swagger';

import { CurrentUser } from '@/shared/decorators/currentUser.decorator.js';
import { JwtAuthDynamicGuard } from '@/src/shared/guards/jwtAuthDynamic.guard.js';
import {
	buildPaginatedResponse,
	buildResponse,
} from '@/src/shared/utils/buildResponse.js';
import type { User } from '../../../usersService/app/schemas/User.js';
import type { EditPropertyDto as EditPropertyData } from '../../app/schemas/EditProperty.js';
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

	@Get()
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
}
