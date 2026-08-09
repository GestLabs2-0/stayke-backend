import { BadRequestException, InternalServerErrorException } from '@nestjs/common';
import { address } from '@solana/kit';

import { RedisService } from '@/shared/redis/redis.service.js';
import type { ChatSummary, SendMessageInput } from '@/src/types/chat.types.js';
import type { ForChatRepo } from '../ports/drivens/ForChatRepo.js';
import type { ForManagingChat } from '../ports/drivers/ForManagingChat.js';
import type { Message } from './schemas/Message.js';

export class ChatCore implements ForManagingChat {
	constructor(
		private readonly repo: ForChatRepo,
		private readonly redis: RedisService,
	) {}

	getGuestChats(guest: string): Promise<ChatSummary[]> {
		this.validateSolanaAddress(guest);
		return this.repo.findGuestChats(guest);
	}

	getHostChats(host: string): Promise<ChatSummary[]> {
		this.validateSolanaAddress(host);
		return this.repo.findHostChats(host);
	}

	getMessages(guest: string, propertyId: number): Promise<Message[]> {
		this.validateSolanaAddress(guest);
		return this.repo.findMessages(guest, propertyId);
	}

	async sendMessage(input: SendMessageInput): Promise<Message> {
		this.validateSolanaAddress(input.guest);
		this.validateSolanaAddress(input.sender);

		if (!input.content.trim()) {
			throw new BadRequestException('Message content cannot be empty');
		}

		await this.repo.save(input);
		const message = await this.repo.findLastMessage(input.guest, input.propertyId);

		if (!message) {
			throw new InternalServerErrorException('Failed to retrieve message after save');
		}

		await this.redis.publish(
			`chat:${input.propertyId}:${input.guest}`,
			JSON.stringify(message),
		);

		return message;
	}

	async markAsRead(guest: string, propertyId: number, reader: string): Promise<void> {
		this.validateSolanaAddress(guest);
		this.validateSolanaAddress(reader);
		await this.repo.markMessagesAsRead(guest, propertyId, reader);
	}

	private validateSolanaAddress(addr: string): void {
		try {
			address(addr);
		} catch {
			throw new BadRequestException(`Invalid Solana address: ${addr}`);
		}
	}
}
