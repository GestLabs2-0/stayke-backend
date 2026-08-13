import {
	BadRequestException,
	ConflictException,
	ForbiddenException,
	NotFoundException,
} from '@nestjs/common';
import { address } from '@solana/kit';

import type { ForChatRepo } from '../ports/drivens/ForChatRepo.js';
import type { ForManagingChat } from '../ports/drivers/ForManagingChat.js';
import type { Conversation } from './schemas/Conversation.js';
import type { Message } from './schemas/Message.js';

export class ChatCore implements ForManagingChat {
	constructor(private readonly repo: ForChatRepo) {}

	async createConversation(
		guestId: string,
		hostId: string,
		propertyId?: number,
	): Promise<Conversation> {
		this.validateWalletAddress(guestId);
		this.validateWalletAddress(hostId);

		if (guestId === hostId) {
			throw new ConflictException('Cannot create a conversation with yourself');
		}

		const existing = await this.repo.findOneConversation({ guestId, hostId });
		if (existing) {
			throw new ConflictException('Conversation already exists between these users');
		}

		const conversation: Conversation = {
			guestId,
			hostId,
			propertyId: propertyId ?? null,
		};

		return this.repo.saveConversation(conversation);
	}

	async updateConversationProperty(
		conversationId: number,
		propertyId: number,
	): Promise<Conversation> {
		const conversation = await this.repo.findConversationById(conversationId);
		if (!conversation) {
			throw new NotFoundException(`Conversation with id ${conversationId} not found`);
		}

		const updated: Conversation = { ...conversation, propertyId };
		return this.repo.saveConversation(updated);
	}

	listConversations(
		userId: string,
		limit?: number,
		offset?: number,
	): Promise<[Conversation[], number]> {
		this.validateWalletAddress(userId);
		return this.repo.findConversationsByUser(userId, limit, offset);
	}

	async getConversation(conversationId: number): Promise<Conversation> {
		const conversation = await this.repo.findConversationById(conversationId);
		if (!conversation) {
			throw new NotFoundException(`Conversation with id ${conversationId} not found`);
		}
		return conversation;
	}

	async sendMessage(
		conversationId: number,
		senderId: string,
		content: string,
	): Promise<Message> {
		this.validateWalletAddress(senderId);

		const conversation = await this.repo.findConversationById(conversationId);
		if (!conversation) {
			throw new NotFoundException(`Conversation with id ${conversationId} not found`);
		}

		if (conversation.guestId !== senderId && conversation.hostId !== senderId) {
			throw new ForbiddenException('User is not part of this conversation');
		}

		const message: Message = {
			conversationId,
			senderId,
			content,
			readAt: null,
		};

		const savedMessage = await this.repo.saveMessage(message);

		// Actualizar updated_at de la conversación para que aparezca arriba en la lista
		await this.repo.saveConversation(conversation);

		return savedMessage;
	}

	async listMessages(
		conversationId: number,
		limit?: number,
		offset?: number,
	): Promise<[Message[], number]> {
		const conversation = await this.repo.findConversationById(conversationId);
		if (!conversation) {
			throw new NotFoundException(`Conversation with id ${conversationId} not found`);
		}

		return this.repo.findMessagesByConversation(conversationId, limit, offset);
	}

	async markMessagesAsRead(conversationId: number, userId: string): Promise<void> {
		const conversation = await this.repo.findConversationById(conversationId);
		if (!conversation) {
			throw new NotFoundException(`Conversation with id ${conversationId} not found`);
		}

		if (conversation.guestId !== userId && conversation.hostId !== userId) {
			throw new ForbiddenException('User is not part of this conversation');
		}

		await this.repo.markAsRead(conversationId, userId);
	}

	private validateWalletAddress(addr: string): void {
		try {
			address(addr);
		} catch {
			throw new BadRequestException(`Invalid wallet address: ${addr}`);
		}
	}
}
