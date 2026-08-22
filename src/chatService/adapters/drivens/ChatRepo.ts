import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import type { Repository } from 'typeorm';

import type { Conversation } from '../../app/schemas/Conversation.js';
import type { Message } from '../../app/schemas/Message.js';
import { Conversation as ConversationEntity } from '../../entities/conversation.entity.js';
import { Message as MessageEntity } from '../../entities/message.entity.js';
import type { ForChatRepo } from '../../ports/drivens/ForChatRepo.js';

@Injectable()
export class ChatRepo implements ForChatRepo {
	constructor(
		@InjectRepository(ConversationEntity)
		private readonly conversationRepo: Repository<ConversationEntity>,
		@InjectRepository(MessageEntity)
		private readonly messageRepo: Repository<MessageEntity>,
	) {}

	saveConversation(conversation: Conversation): Promise<Conversation> {
		const entity = Object.assign(new ConversationEntity(), conversation);
		return this.conversationRepo.save(entity);
	}

	findOneConversation(criteria: {
		guestId: string;
		hostId: string;
	}): Promise<Conversation | null> {
		return this.conversationRepo.findOne({ where: criteria });
	}

	findConversationBetween(userA: string, userB: string): Promise<Conversation | null> {
		return this.conversationRepo.findOne({
			where: [
				{ guestId: userA, hostId: userB },
				{ guestId: userB, hostId: userA },
			],
		});
	}

	async touchConversation(conversationId: number): Promise<void> {
		await this.conversationRepo.update(conversationId, {
			updated_at: new Date(),
		});
	}

	findConversationById(id: number): Promise<Conversation | null> {
		return this.conversationRepo.findOne({
			where: { id },
			relations: { guest: true, host: true },
		});
	}

	findConversationsByUser(
		userId: string,
		limit?: number,
		offset?: number,
	): Promise<[Conversation[], number]> {
		return this.conversationRepo.findAndCount({
			where: [{ guestId: userId }, { hostId: userId }],
			relations: { guest: true, host: true },
			take: limit ?? 10,
			skip: offset ?? 0,
			order: { updated_at: 'DESC' },
		});
	}

	saveMessage(message: Message): Promise<Message> {
		const entity = Object.assign(new MessageEntity(), message);
		return this.messageRepo.save(entity);
	}

	findMessagesByConversation(
		conversationId: number,
		limit?: number,
		offset?: number,
	): Promise<[Message[], number]> {
		return this.messageRepo.findAndCount({
			where: { conversationId },
			take: limit ?? 20,
			skip: offset ?? 0,
			order: { created_at: 'ASC' },
		});
	}

	async markAsRead(conversationId: number, userId: string): Promise<void> {
		await this.messageRepo
			.createQueryBuilder()
			.update(MessageEntity)
			.set({ readAt: new Date() })
			.where('conversation_id = :conversationId', { conversationId })
			.andWhere('sender_id != :userId', { userId })
			.andWhere('read_at IS NULL')
			.execute();
	}
}
