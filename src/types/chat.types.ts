export interface ChatSummary {
	propertyId: number;
	propertyTitle: string;
	guestOwner: string;
	guestName: string;
	lastMessage: string;
	lastMessageAt: Date;
	unreadCount: number;
}

export interface SendMessageInput {
	propertyId: number;
	guest: string;
	sender: string;
	content: string;
}
