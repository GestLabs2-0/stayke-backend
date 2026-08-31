import type { Conversation } from '../../app/schemas/Conversation.js';
import type { ConversationWithContact } from '../../app/schemas/ConversationWithContact.js';
import type { Message } from '../../app/schemas/Message.js';

export interface ForManagingChat {
	// === Conversations ===
	createConversation(
		guestId: string,
		hostId: string,
		propertyId?: number,
	): Promise<Conversation>;

	updateConversationProperty(
		conversationId: number,
		propertyId: number,
	): Promise<Conversation>;

	listConversations(
		userId: string,
		limit?: number,
		offset?: number,
	): Promise<[ConversationWithContact[], number]>;

	getConversation(conversationId: number): Promise<ConversationWithContact>;

	// === Messages ===
	sendMessage(
		conversationId: number,
		senderId: string,
		content: string,
	): Promise<Message>;

	listMessages(
		conversationId: number,
		limit?: number,
		offset?: number,
	): Promise<[Message[], number]>;

	markMessagesAsRead(conversationId: number, userId: string): Promise<void>;
}
