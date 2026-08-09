import {
	Body,
	Controller,
	Delete,
	Get,
	Inject,
	Param,
	ParseIntPipe,
	Post,
	Query,
	UseGuards,
} from '@nestjs/common';
import {
	ApiBody,
	ApiCreatedResponse,
	ApiOkResponse,
	ApiOperation,
	ApiParam,
	ApiQuery,
	ApiTags,
} from '@nestjs/swagger';
import { seconds, Throttle } from '@nestjs/throttler';

import { ApiErrorsWithConflict } from '@/src/shared/swagger/decorators/apiErrorsWithConflict.decorator.js';
import { ApiErrorsWithNotFound } from '@/src/shared/swagger/decorators/apiErrorsWithNotFound.decorator.js';
import {
	buildPaginatedResponse,
	buildResponse,
} from '@/src/shared/utils/buildResponse.js';
import { AdminJwtGuard } from '../../app/auth/AdminJwtGuard.js';
import {
	AdminCreatedResponseDto,
	AdminDeletedResponseDto,
	AdminListResponseDto,
	AdminResponseDto,
} from '../../app/schemas/adminSwagger.schema.js';
import type { ForAdminAuth } from '../../ports/drivers/ForAdminAuth.js';
import type { ForManagingAdmins } from '../../ports/drivers/ForManagingAdmins.js';
import { FOR_ADMIN_AUTH, FOR_MANAGING_ADMINS } from '../../tokens.js';
import { CreateAdminDto, LoginRequestDto } from './admin.dtos.js';

@ApiTags('Admins')
@Controller('admins')
export class AdminController {
	constructor(
		@Inject(FOR_MANAGING_ADMINS)
		private readonly core: ForManagingAdmins,
		@Inject(FOR_ADMIN_AUTH)
		private readonly auth: ForAdminAuth,
	) {}

	@Post('login')
	@Throttle({ default: { limit: 5, ttl: seconds(60) } })
	@ApiOperation({
		summary: 'Admin login',
		description: 'Authenticate an admin with email and password. Returns JWT tokens.',
	})
	@ApiBody({ type: LoginRequestDto })
	@ApiOkResponse({ description: 'Login exitoso' })
	async login(@Body() data: LoginRequestDto) {
		const tokens = await this.auth.login(data);
		return buildResponse(tokens, 'Login exitoso', true);
	}

	@UseGuards(AdminJwtGuard)
	@Post()
	@Throttle({ default: { limit: 5, ttl: seconds(60) } })
	@ApiOperation({
		summary: 'Create a new admin',
		description: 'Register a new admin with email, password, and role.',
	})
	@ApiBody({ type: CreateAdminDto })
	@ApiCreatedResponse({
		description: 'Admin created successfully',
		type: AdminCreatedResponseDto,
	})
	@ApiErrorsWithConflict()
	async createAdmin(@Body() data: CreateAdminDto) {
		const result = await this.core.createAdmin(data);
		return buildResponse(result, 'Admin created successfully', true);
	}

	@UseGuards(AdminJwtGuard)
	@Get()
	@ApiOperation({
		summary: 'List all admins',
		description: 'Retrieve a paginated list of all admins.',
	})
	@ApiOkResponse({
		description: 'List of admins',
		type: AdminListResponseDto,
	})
	@ApiQuery({
		name: 'limit',
		required: false,
		description: 'Number of admins to return (default: 10)',
		example: 10,
	})
	@ApiQuery({
		name: 'offset',
		required: false,
		description: 'Number of admins to skip (default: 0)',
		example: 0,
	})
	async getAdmins(
		@Query('limit', new ParseIntPipe({ optional: true })) limit?: number,
		@Query('offset', new ParseIntPipe({ optional: true })) offset?: number,
	) {
		const safeLimit = limit !== undefined && limit > 0 ? Math.min(limit, 100) : 10;
		const safeOffset = offset !== undefined && offset >= 0 ? offset : 0;

		const [admins, total] = await this.core.getAdmins(safeLimit, safeOffset);
		return buildPaginatedResponse(admins, 'Admins retrieved successfully', true, {
			limit: safeLimit,
			skip: safeOffset,
			total,
		});
	}

	@UseGuards(AdminJwtGuard)
	@Get(':id')
	@ApiOperation({
		summary: 'Get an admin by ID',
		description: 'Retrieve a single admin by their ID.',
	})
	@ApiParam({ name: 'id', description: 'Admin ID', example: 1 })
	@ApiOkResponse({ description: 'Admin found', type: AdminResponseDto })
	@ApiErrorsWithNotFound()
	async getOneAdmin(@Param('id', ParseIntPipe) id: number) {
		const admin = await this.core.getOneAdmin({ id });
		return buildResponse(admin, 'Admin retrieved successfully', true);
	}

	@UseGuards(AdminJwtGuard)
	@Delete(':id')
	@Throttle({ default: { limit: 5, ttl: seconds(60) } })
	@ApiOperation({
		summary: 'Delete an admin',
		description: 'Delete an admin by their ID.',
	})
	@ApiParam({ name: 'id', description: 'Admin ID', example: 1 })
	@ApiOkResponse({
		description: 'Admin deleted successfully',
		type: AdminDeletedResponseDto,
	})
	@ApiErrorsWithNotFound()
	async deleteAdmin(@Param('id', ParseIntPipe) id: number) {
		await this.core.deleteAdmin(id);
		return buildResponse(null, 'Admin deleted successfully', true);
	}
}
