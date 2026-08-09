import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { IsNull, Not, Repository } from 'typeorm';

import type { ChatSummary, SendMessageInput } from '@/src/types/chat.types.js';
import type { Message } from '../../app/schemas/Message.js';
import { Message as MessageEntity } from '../../entities/message.entity.js';
import type { ForChatRepo } from '../../ports/drivens/ForChatRepo.js';

@Injectable()
export class ChatRepo implements ForChatRepo {
	constructor(
		@InjectRepository(MessageEntity)
		private readonly repo: Repository<MessageEntity>,
	) {}

	async findGuestChats(guest: string): Promise<ChatSummary[]> {
		const rows = await this.repo
			.createQueryBuilder('m')
			.innerJoin('m.property', 'p')
			.innerJoin('m.guest', 'g')
			.where('m.guest_id = :guest', { guest })
			.groupBy('p.id, p.title, g.owner, g.name')
			.select(['p.id', 'p.title', 'g.owner', 'g.name'])
			.addSelect('MAX(m.created_at)', 'lastMessageAt')
			.addSelect(
				sub =>
					sub
						.select('m2.content')
						.from(MessageEntity, 'm2')
						.where('m2.property_id = p.id')
						.andWhere('m2.guest_id = :guest', { guest })
						.orderBy('m2.created_at', 'DESC')
						.limit(1),
				'lastMessage',
			)
			.addSelect(
				sub =>
					sub
						.select('COUNT(*)')
						.from(MessageEntity, 'm3')
						.where('m3.property_id = p.id')
						.andWhere('m3.guest_id = :guest', { guest })
						.andWhere('m3.sender_id != :guest')
						.andWhere('m3.read_at IS NULL'),
				'unreadCount',
			)
			.orderBy('"lastMessageAt"', 'DESC')
			.getRawMany<{
				p_id: number;
				p_title: string;
				g_owner: string;
				g_name: string;
				lastMessageAt: string;
				lastMessage: string | null;
				unreadCount: string;
			}>();

		return rows.map(r => ({
			propertyId: r.p_id,
			propertyTitle: r.p_title,
			guestOwner: r.g_owner,
			guestName: r.g_name,
			lastMessage: r.lastMessage ?? '',
			lastMessageAt: new Date(r.lastMessageAt),
			unreadCount: Number(r.unreadCount),
		}));
	}

	async findHostChats(host: string): Promise<ChatSummary[]> {
		const rows = await this.repo
			.createQueryBuilder('m')
			.innerJoin('m.property', 'p')
			.innerJoin('m.guest', 'g')
			.where('p.host_id = :host', { host })
			.groupBy('p.id, p.title, g.owner, g.name')
			.select(['p.id', 'p.title', 'g.owner', 'g.name'])
			.addSelect('MAX(m.created_at)', 'lastMessageAt')
			.addSelect(
				sub =>
					sub
						.select('m2.content')
						.from(MessageEntity, 'm2')
						.where('m2.property_id = p.id')
						.andWhere('m2.guest_id = g.owner')
						.orderBy('m2.created_at', 'DESC')
						.limit(1),
				'lastMessage',
			)
			.addSelect(
				sub =>
					sub
						.select('COUNT(*)')
						.from(MessageEntity, 'm3')
						.where('m3.property_id = p.id')
						.andWhere('m3.guest_id = g.owner')
						.andWhere('m3.sender_id != g.owner')
						.andWhere('m3.read_at IS NULL'),
				'unreadCount',
			)
			.orderBy('"lastMessageAt"', 'DESC')
			.getRawMany<{
				p_id: number;
				p_title: string;
				g_owner: string;
				g_name: string;
				lastMessageAt: string;
				lastMessage: string | null;
				unreadCount: string;
			}>();

		return rows.map(r => ({
			propertyId: r.p_id,
			propertyTitle: r.p_title,
			guestOwner: r.g_owner,
			guestName: r.g_name,
			lastMessage: r.lastMessage ?? '',
			lastMessageAt: new Date(r.lastMessageAt),
			unreadCount: Number(r.unreadCount),
		}));
	}

	async findMessages(guest: string, propertyId: number): Promise<Message[]> {
		const entities = await this.repo.find({
			where: {
				property: { id: propertyId },
				guest: { owner: guest },
			},
			relations: ['property', 'guest', 'sender'],
			order: { created_at: 'ASC' },
		});

		return entities.map(e => this.toMessage(e));
	}

	async findLastMessage(guest: string, propertyId: number): Promise<Message | null> {
		const entity = await this.repo.findOne({
			where: {
				property: { id: propertyId },
				guest: { owner: guest },
			},
			relations: ['property', 'guest', 'sender'],
			order: { created_at: 'DESC' },
		});
		return entity ? this.toMessage(entity) : null;
	}

	async save(input: SendMessageInput): Promise<void> {
		const entity = this.repo.create({
			property: { id: input.propertyId },
			guest: { owner: input.guest },
			sender: { owner: input.sender },
			content: input.content,
		});
		await this.repo.save(entity);
	}

	async markMessagesAsRead(
		guest: string,
		propertyId: number,
		reader: string,
	): Promise<void> {
		await this.repo.update(
			{
				property: { id: propertyId },
				guest: { owner: guest },
				sender: { owner: Not(reader) },
				readAt: IsNull(),
			},
			{ readAt: new Date() },
		);
	}

	private toMessage(e: MessageEntity): Message {
		return {
			id: e.id,
			property: { id: e.property.id, title: e.property.title },
			guest: { owner: e.guest.owner, name: e.guest.name },
			sender: { owner: e.sender.owner, name: e.sender.name },
			content: e.content,
			readAt: e.readAt,
			createdAt: e.created_at,
			updatedAt: e.updated_at,
		};
	}
}
