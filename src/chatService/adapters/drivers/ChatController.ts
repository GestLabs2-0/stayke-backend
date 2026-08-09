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
	ApiOkResponse,
	ApiOperation,
	ApiParam,
	ApiQuery,
	ApiTags,
} from '@nestjs/swagger';

import { CurrentUser } from '@/shared/decorators/currentUser.decorator.js';
import { JwtAuthGuard } from '@/shared/guards/jwtAuth.guard.js';
import { buildResponse } from '@/src/shared/utils/buildResponse.js';
import type { ForManagingChat } from '../../ports/drivers/ForManagingChat.js';
import { FOR_MANAGING_CHAT } from '../../tokens.js';

@ApiTags('Chat')
@Controller('chat')
@UseGuards(JwtAuthGuard)
export class ChatController {
	constructor(
		@Inject(FOR_MANAGING_CHAT)
		private readonly core: ForManagingChat,
	) {}

	@Get('guest')
	@ApiOperation({
		summary: 'List guest chats',
		description:
			'Returns all conversations for the authenticated guest, grouped by property.',
	})
	@ApiOkResponse({ description: 'List of chat summaries' })
	async getGuestChats(@CurrentUser() user: { address: string }) {
		const chats = await this.core.getGuestChats(user.address);
		return buildResponse(chats, 'Chats retrieved successfully', true);
	}

	@Get('host')
	@ApiOperation({
		summary: 'List host chats',
		description:
			'Returns all conversations across all properties owned by the authenticated host.',
	})
	@ApiOkResponse({ description: 'List of chat summaries' })
	async getHostChats(@CurrentUser() user: { address: string }) {
		const chats = await this.core.getHostChats(user.address);
		return buildResponse(chats, 'Chats retrieved successfully', true);
	}

	@Get(':propertyId/messages')
	@ApiOperation({
		summary: 'Get conversation messages',
		description: 'Returns all messages for a specific guest+property conversation.',
	})
	@ApiParam({ name: 'propertyId', description: 'Property ID', example: 1 })
	@ApiQuery({
		name: 'guest',
		description: 'Guest wallet address (44-char Solana)',
		example: 'AbCdEfGhIjKlMnOpQrStUvWxYz1234567890abcdefgh',
	})
	@ApiOkResponse({ description: 'List of messages' })
	async getMessages(
		@Param('propertyId', ParseIntPipe) propertyId: number,
		@Query('guest') guest: string,
	) {
		const messages = await this.core.getMessages(guest, propertyId);
		return buildResponse(messages, 'Messages retrieved successfully', true);
	}

	@Post(':propertyId/messages')
	@ApiOperation({
		summary: 'Send a message',
		description:
			'Sends a message in a guest+property conversation. The sender is derived from the JWT.',
	})
	@ApiParam({ name: 'propertyId', description: 'Property ID', example: 1 })
	@ApiOkResponse({ description: 'Message sent' })
	async sendMessage(
		@Param('propertyId', ParseIntPipe) propertyId: number,
		@Body('guest') guest: string,
		@Body('content') content: string,
		@CurrentUser() user: { address: string },
	) {
		const message = await this.core.sendMessage({
			propertyId,
			guest,
			sender: user.address,
			content,
		});
		return buildResponse(message, 'Message sent successfully', true);
	}

	@Patch(':propertyId/read')
	@ApiOperation({
		summary: 'Mark messages as read',
		description: 'Marks all messages from the other participant as read.',
	})
	@ApiParam({ name: 'propertyId', description: 'Property ID', example: 1 })
	@ApiQuery({
		name: 'guest',
		description: 'Guest wallet address (conversation identifier)',
		example: 'AbCdEfGhIjKlMnOpQrStUvWxYz1234567890abcdefgh',
	})
	@ApiOkResponse({ description: 'Marked as read' })
	async markAsRead(
		@Param('propertyId', ParseIntPipe) propertyId: number,
		@Query('guest') guest: string,
		@CurrentUser() user: { address: string },
	) {
		await this.core.markAsRead(guest, propertyId, user.address);
		return buildResponse(null, 'Messages marked as read', true);
	}
}
