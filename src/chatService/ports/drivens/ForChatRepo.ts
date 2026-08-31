import type { Conversation } from '../../app/schemas/Conversation.js';
import type { Message } from '../../app/schemas/Message.js';

export interface ForChatRepo {
	saveConversation(conversation: Conversation): Promise<Conversation>;

	findOneConversation(criteria: {
		guestId: string;
		hostId: string;
	}): Promise<Conversation | null>;

	findConversationBetween(userA: string, userB: string): Promise<Conversation | null>;

	touchConversation(conversationId: number): Promise<void>;

	findConversationById(id: number): Promise<Conversation | null>;

	findConversationsByUser(
		userId: string,
		limit?: number,
		offset?: number,
	): Promise<[Conversation[], number]>;

	saveMessage(message: Message): Promise<Message>;

	findMessagesByConversation(
		conversationId: number,
		limit?: number,
		offset?: number,
	): Promise<[Message[], number]>;

	markAsRead(conversationId: number, userId: string): Promise<void>;
}
