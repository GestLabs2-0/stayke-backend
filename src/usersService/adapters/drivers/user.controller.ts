import {
	BadRequestException,
	Body,
	Controller,
	ForbiddenException,
	Get,
	Inject,
	Param,
	ParseIntPipe,
	Post,
	Put,
	Query,
	UseGuards,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
	ApiBody,
	ApiConsumes,
	ApiCreatedResponse,
	ApiOkResponse,
	ApiOperation,
	ApiParam,
	ApiQuery,
	ApiTags,
} from '@nestjs/swagger';

import { CurrentUser } from '@/shared/decorators/currentUser.decorator.js';
import { ApiErrorsWithConflict } from '@/shared/swagger/decorators/apiErrorsWithConflict.decorator.js';
import { ApiErrorsWithNotFound } from '@/shared/swagger/decorators/apiErrorsWithNotFound.decorator.js';
import { JwtAuthDynamicGuard } from '@/src/shared/guards/jwtAuthDynamic.guard.js';
import {
	buildPaginatedResponse,
	buildResponse,
} from '@/src/shared/utils/buildResponse.js';
import type { UploadableFile } from '@/src/types/storage.types.js';
import type { User } from '../../app/schemas/User.js';
import {
	UserCreatedResponseDto,
	UserListResponseDto,
	UserUpdatedResponseDto,
} from '../../app/schemas/userSwagger.schema.js';
import type { ForManagingUsers } from '../../ports/drivers/ForManagingUsers.js';
import { FOR_MANAGING_USERS } from '../../tokens.js';
import { CreateUserDto, EditUserDto } from './user.dtos.js';

//
@ApiTags('Users')
@Controller('Users')
export class UserController {
	constructor(
		@Inject(FOR_MANAGING_USERS) private readonly usersCore: ForManagingUsers,
		private readonly configService: ConfigService,
	) {}

	@Post()
	@ApiOperation({
		summary: 'Create a new user',
		description:
			'Register a new user with a Solana wallet address and basic profile information.',
	})
	@ApiBody({ type: CreateUserDto })
	@ApiCreatedResponse({
		description: 'User created successfully',
		type: UserCreatedResponseDto,
	})
	@ApiErrorsWithConflict()
	async createUser(@Body() data: CreateUserDto) {
		const result = await this.usersCore.createNewUser(data);
		return buildResponse(result, 'User created successfully', true);
	}

	@Get()
	@ApiOperation({
		summary: 'List all users',
		description: 'Retrieve a paginated list of all registered users.',
	})
	@ApiOkResponse({
		description: 'List of users',
		type: UserListResponseDto,
	})
	@ApiQuery({
		name: 'limit',
		required: false,
		description: 'Number of users to return (default: 10)',
		example: 10,
	})
	@ApiQuery({
		name: 'offset',
		required: false,
		description: 'Number of users to skip (default: 0)',
		example: 0,
	})
	async getUsers(
		@Query('limit', new ParseIntPipe({ optional: true })) limit?: number,
		@Query('offset', new ParseIntPipe({ optional: true })) offset?: number,
	) {
		const safeLimit = limit !== undefined && limit > 0 ? Math.min(limit, 100) : 10;
		const safeOffset = offset !== undefined && offset >= 0 ? offset : 0;

		const [users, total] = await this.usersCore.getUsers(safeLimit, safeOffset);
		return buildPaginatedResponse(users, 'Users retrieved successfully', true, {
			limit: safeLimit,
			skip: safeOffset,
			total,
		});
	}

	@Put('/avatar')
	@ApiOperation({
		summary: 'Upload user avatar',
		description:
			'Uploads a new avatar image for an existing user. Only the authenticated owner can upload their own avatar.',
	})
	@ApiConsumes('multipart/form-data')
	@ApiOkResponse({
		description: 'Avatar updated successfully',
		type: UserUpdatedResponseDto,
	})
	@ApiErrorsWithNotFound()
	@UseGuards(JwtAuthDynamicGuard)
	async uploadAvatar(@Body() body: { file: UploadableFile }, @CurrentUser() user: User) {
		if (!body?.file?.buffer) {
			throw new BadRequestException('Avatar file is required');
		}

		const result = await this.usersCore.uploadAvatar(user.owner, body.file);

		return buildResponse(result, 'Avatar updated successfully', true);
	}

	@Put(':owner')
	@ApiOperation({
		summary: 'Edit a user',
		description:
			'Update profile information for an existing user by their Solana wallet address.',
	})
	@ApiParam({
		name: 'owner',
		description: 'Solana wallet address of the user',
		example: '5kUeXqPYRvFJ1iTNxpCjL...',
	})
	@ApiBody({ type: EditUserDto })
	@ApiOkResponse({
		description: 'User updated successfully',
		type: UserUpdatedResponseDto,
	})
	@ApiErrorsWithNotFound()
	@ApiErrorsWithConflict()
	@UseGuards(JwtAuthDynamicGuard)
	async editUser(@Param('owner') owner: string, @Body() data: EditUserDto) {
		const result = await this.usersCore.editUser(owner, data);

		return buildResponse(result, 'User updated successfully', true);
	}

	@Post('verify-identity')
	@ApiOperation({
		summary: 'Verify user identity (MVP only)',
		description:
			'Creates a mock on-chain identity and links it to the user profile. Available only when MVP env flag is enabled.',
	})
	@ApiOkResponse({
		description: 'Identity verified successfully',
		type: UserUpdatedResponseDto,
	})
	@ApiErrorsWithNotFound()
	@UseGuards(JwtAuthDynamicGuard)
	async verifyIdentity(@CurrentUser() user: User) {
		const isMvp = this.configService.get<string>('MVP') === 'true';
		if (!isMvp) {
			throw new ForbiddenException('MVP mode is not enabled');
		}

		const result = await this.usersCore.verifyIdentity(user);
		return buildResponse(result, 'Identity verified successfully', true);
	}
}
