import type { ChatSummary, SendMessageInput } from '@/src/types/chat.types.js';
import type { Message } from '../../app/schemas/Message.js';

export interface ForChatRepo {
	findGuestChats(guest: string): Promise<ChatSummary[]>;
	findHostChats(host: string): Promise<ChatSummary[]>;
	findMessages(guest: string, propertyId: number): Promise<Message[]>;
	findLastMessage(guest: string, propertyId: number): Promise<Message | null>;
	save(input: SendMessageInput): Promise<void>;
	markMessagesAsRead(guest: string, propertyId: number, reader: string): Promise<void>;
}
