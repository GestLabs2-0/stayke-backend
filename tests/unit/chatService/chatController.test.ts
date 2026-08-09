import { ChatController } from '@/src/chatService/adapters/drivers/ChatController.js';
import type { Message } from '@/src/chatService/app/schemas/Message.js';
import type { ForManagingChat } from '@/src/chatService/ports/drivers/ForManagingChat.js';
import type { ChatSummary } from '@/src/types/chat.types.js';
import { createMock, Mock } from '@/tests/utils/mock.js';

const VALID_ADDRESS = 'GAk7zcuMHh8XkHSFdWtt4vtiJZPp8MYadiET9KmEvixi';
const VALID_ADDRESS_2 = '2qQusCyYK6Lv8wR2hi3ZNEEJgcTZnKYWo5kDMAZ61Aqj';

const mockMessage = (overrides: Partial<Message> = {}): Message => ({
	id: 1,
	property: { id: 1, title: 'Casa Test' },
	guest: { owner: VALID_ADDRESS, name: 'Guest' },
	sender: { owner: VALID_ADDRESS, name: 'Guest' },
	content: 'Hola',
	readAt: null,
	createdAt: new Date(),
	updatedAt: new Date(),
	...overrides,
});

const mockChatSummary = (overrides: Partial<ChatSummary> = {}): ChatSummary => ({
	propertyId: 1,
	propertyTitle: 'Casa Test',
	guestOwner: VALID_ADDRESS,
	guestName: 'Guest',
	lastMessage: 'Hola',
	lastMessageAt: new Date(),
	unreadCount: 0,
	...overrides,
});

const mockUser = { address: VALID_ADDRESS };

describe('ChatController', () => {
	let controller: ChatController;
	let mockCore: Mock<ForManagingChat>;

	beforeEach(() => {
		mockCore = createMock<ForManagingChat>();
		controller = new ChatController(mockCore);
	});

	describe('getGuestChats', () => {
		it('debe extraer la address del JWT y delegar al core', async () => {
			const summary = mockChatSummary();
			mockCore.getGuestChats.mockResolvedValue([summary]);

			const result = await controller.getGuestChats(mockUser);

			expect(mockCore.getGuestChats).toHaveBeenCalledWith(VALID_ADDRESS);
			expect(result).toEqual({
				data: [summary],
				message: 'Chats retrieved successfully',
				status: true,
			});
		});
	});

	describe('getHostChats', () => {
		it('debe extraer la address del JWT y delegar al core', async () => {
			mockCore.getHostChats.mockResolvedValue([]);

			const result = await controller.getHostChats(mockUser);

			expect(mockCore.getHostChats).toHaveBeenCalledWith(VALID_ADDRESS);
			expect(result.data).toEqual([]);
		});
	});

	describe('getMessages', () => {
		it('debe pasar propertyId y guest al core', async () => {
			const msg = mockMessage();
			mockCore.getMessages.mockResolvedValue([msg]);

			const result = await controller.getMessages(1, VALID_ADDRESS_2);

			expect(mockCore.getMessages).toHaveBeenCalledWith(VALID_ADDRESS_2, 1);
			expect(result).toEqual({
				data: [msg],
				message: 'Messages retrieved successfully',
				status: true,
			});
		});
	});

	describe('sendMessage', () => {
		it('debe construir SendMessageInput con sender del JWT', async () => {
			const msg = mockMessage({
				sender: { owner: VALID_ADDRESS, name: 'Guest' },
				content: 'Hola!',
			});
			mockCore.sendMessage.mockResolvedValue(msg);

			const result = await controller.sendMessage(1, VALID_ADDRESS, 'Hola!', mockUser);

			expect(mockCore.sendMessage).toHaveBeenCalledWith({
				propertyId: 1,
				guest: VALID_ADDRESS,
				sender: VALID_ADDRESS,
				content: 'Hola!',
			});
			expect(result).toEqual({
				data: msg,
				message: 'Message sent successfully',
				status: true,
			});
		});
	});

	describe('markAsRead', () => {
		it('debe usar reader del JWT', async () => {
			mockCore.markAsRead.mockResolvedValue(undefined);

			const result = await controller.markAsRead(1, VALID_ADDRESS, mockUser);

			expect(mockCore.markAsRead).toHaveBeenCalledWith(VALID_ADDRESS, 1, VALID_ADDRESS);
			expect(result).toEqual({
				data: null,
				message: 'Messages marked as read',
				status: true,
			});
		});
	});
});
