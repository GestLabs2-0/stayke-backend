import {
	Body,
	Controller,
	Inject,
	Param,
	ParseIntPipe,
	Post,
	Put,
	UseGuards,
} from '@nestjs/common';
import { ApiBody, ApiOkResponse, ApiOperation, ApiParam, ApiTags } from '@nestjs/swagger';

import { CurrentUser } from '@/shared/decorators/currentUser.decorator.js';
import { JwtAuthDynamicGuard } from '@/src/shared/guards/jwtAuthDynamic.guard.js';
import { buildResponse } from '@/src/shared/utils/buildResponse.js';
import type { User } from '../../../usersService/app/schemas/User.js';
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
	@ApiOkResponse({ description: 'Property created successfully' })
	async create(@Body() body: CreatePropertyDto, @CurrentUser() user: User) {
		const result = await this.core.createProperty({
			...body,
			hostId: user.address,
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
	@ApiOkResponse({ description: 'Property updated successfully' })
	async edit(@Param('id', ParseIntPipe) id: number, @Body() body: EditPropertyDto) {
		const result = await this.core.editProperty(id, body);
		return buildResponse(result, 'Property updated successfully', true);
	}
}
