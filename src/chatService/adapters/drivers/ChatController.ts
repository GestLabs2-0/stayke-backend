import {
	Body,
	Controller,
	Get,
	Inject,
	Param,
	ParseIntPipe,
	Patch,
	Post,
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

import { CurrentUser } from '@/shared/decorators/currentUser.decorator.js';
import { JwtAuthDynamicGuard } from '@/src/shared/guards/jwtAuthDynamic.guard.js';
import {
	buildPaginatedResponse,
	buildResponse,
} from '@/src/shared/utils/buildResponse.js';
import type { User } from '@/src/usersService/app/schemas/User.js';
import type { ForManagingChat } from '../../ports/drivers/ForManagingChat.js';
import { FOR_MANAGING_CHAT } from '../../tokens.js';
import { CreateConversationDto, UpdatePropertyTagDto } from './chat.dtos.js';

@ApiTags('Chat')
@Controller('chat')
@UseGuards(JwtAuthDynamicGuard)
export class ChatController {
	constructor(
		@Inject(FOR_MANAGING_CHAT)
		private readonly core: ForManagingChat,
	) {}

	// === Conversations ===

	@Post('conversations')
	@ApiOperation({
		summary: 'Create conversation',
		description: 'Create a new conversation between the authenticated guest and a host.',
	})
	@ApiBody({ type: CreateConversationDto })
	@ApiOkResponse({ description: 'Conversation created successfully' })
	async createConversation(
		@Body() body: CreateConversationDto,
		@CurrentUser() user: User,
	) {
		const conversation = await this.core.createConversation(
			user.owner,
			body.hostId,
			body.propertyId,
		);
		return buildResponse(conversation, 'Conversation created successfully', true);
	}

	@Get('conversations')
	@ApiOperation({
		summary: 'List my conversations',
		description:
			'Retrieve a paginated list of conversations for the authenticated user (as guest or host).',
	})
	@ApiOkResponse({ description: 'Conversations retrieved successfully' })
	@ApiQuery({
		name: 'limit',
		required: false,
		description: 'Number of conversations to return (default: 10)',
		example: 10,
	})
	@ApiQuery({
		name: 'offset',
		required: false,
		description: 'Number of conversations to skip (default: 0)',
		example: 0,
	})
	async listConversations(
		@CurrentUser() user: User,
		@Query('limit', new ParseIntPipe({ optional: true })) limit?: number,
		@Query('offset', new ParseIntPipe({ optional: true })) offset?: number,
	) {
		const safeLimit = limit !== undefined && limit > 0 ? Math.min(limit, 100) : 10;
		const safeOffset = offset !== undefined && offset >= 0 ? offset : 0;

		const [conversations, total] = await this.core.listConversations(
			user.owner,
			safeLimit,
			safeOffset,
		);
		return buildPaginatedResponse(
			conversations,
			'Conversations retrieved successfully',
			true,
			{ limit: safeLimit, skip: safeOffset, total },
		);
	}

	@Patch('conversations/:id/property')
	@ApiOperation({
		summary: 'Update conversation property tag',
		description:
			'Update the property tag of an existing conversation to provide context about which property is being discussed.',
	})
	@ApiParam({ name: 'id', description: 'Conversation ID', example: 1 })
	@ApiBody({ type: UpdatePropertyTagDto })
	@ApiOkResponse({ description: 'Property tag updated successfully' })
	async updateConversationProperty(
		@Param('id', ParseIntPipe) id: number,
		@Body() body: UpdatePropertyTagDto,
	) {
		const conversation = await this.core.updateConversationProperty(id, body.propertyId);
		return buildResponse(conversation, 'Property tag updated successfully', true);
	}

	// === Messages ===

	@Get('conversations/:id/messages')
	@ApiOperation({
		summary: 'List messages',
		description:
			'Retrieve a paginated list of messages from a conversation, ordered chronologically.',
	})
	@ApiParam({ name: 'id', description: 'Conversation ID', example: 1 })
	@ApiOkResponse({ description: 'Messages retrieved successfully' })
	@ApiQuery({
		name: 'limit',
		required: false,
		description: 'Number of messages to return (default: 20)',
		example: 20,
	})
	@ApiQuery({
		name: 'offset',
		required: false,
		description: 'Number of messages to skip (default: 0)',
		example: 0,
	})
	async listMessages(
		@Param('id', ParseIntPipe) id: number,
		@Query('limit', new ParseIntPipe({ optional: true })) limit?: number,
		@Query('offset', new ParseIntPipe({ optional: true })) offset?: number,
	) {
		const safeLimit = limit !== undefined && limit > 0 ? Math.min(limit, 100) : 20;
		const safeOffset = offset !== undefined && offset >= 0 ? offset : 0;

		const [messages, total] = await this.core.listMessages(id, safeLimit, safeOffset);
		return buildPaginatedResponse(messages, 'Messages retrieved successfully', true, {
			limit: safeLimit,
			skip: safeOffset,
			total,
		});
	}
}
