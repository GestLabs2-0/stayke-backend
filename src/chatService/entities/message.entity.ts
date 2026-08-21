import { Column, Entity, JoinColumn, ManyToOne } from 'typeorm';

import { BaseEntity } from '@/src/shared/entities/base.entity.js';
import { UsersStayke } from '@/src/usersService/entities/user.entity.js';
import { Conversation } from './conversation.entity.js';

@Entity('messages')
export class Message extends BaseEntity {
	@ManyToOne(() => Conversation, { nullable: false })
	@JoinColumn({ name: 'conversation_id' })
	conversation!: Conversation;

	@Column({ type: 'int', name: 'conversation_id' })
	conversationId!: number;

	@Column({ type: 'varchar', length: 44, name: 'sender_id' })
	senderId!: string;

	@ManyToOne(() => UsersStayke, { nullable: false })
	@JoinColumn({ name: 'sender_id', referencedColumnName: 'owner' })
	sender!: UsersStayke;

	@Column({ type: 'text' })
	content!: string;

	@Column({ type: 'timestamp', nullable: true, name: 'read_at' })
	readAt!: Date | null;
}
