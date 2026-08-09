import type { ChatSummary, SendMessageInput } from '@/src/types/chat.types.js';
import type { Message } from '../../app/schemas/Message.js';

export interface ForManagingChat {
	getGuestChats(guest: string): Promise<ChatSummary[]>;
	getHostChats(host: string): Promise<ChatSummary[]>;
	getMessages(guest: string, propertyId: number): Promise<Message[]>;
	sendMessage(input: SendMessageInput): Promise<Message>;
	markAsRead(guest: string, propertyId: number, reader: string): Promise<void>;
}
