import { BadRequestException, InternalServerErrorException } from '@nestjs/common';

import { ChatCore } from '@/src/chatService/app/ChatCore.js';
import type { Message } from '@/src/chatService/app/schemas/Message.js';
import type { ForChatRepo } from '@/src/chatService/ports/drivens/ForChatRepo.js';
import type { ChatSummary, SendMessageInput } from '@/src/types/chat.types.js';
import { createMock, Mock } from '@/tests/utils/mock.js';

const VALID_ADDRESS = 'GAk7zcuMHh8XkHSFdWtt4vtiJZPp8MYadiET9KmEvixi';
const VALID_ADDRESS_2 = '2qQusCyYK6Lv8wR2hi3ZNEEJgcTZnKYWo5kDMAZ61Aqj';
const INVALID_SHORT = 'tooshort';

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

describe('ChatCore', () => {
	let core: ChatCore;
	let mockRepo: Mock<ForChatRepo>;
	let mockRedis: { publish: ReturnType<typeof vi.fn> };

	beforeEach(() => {
		mockRepo = createMock<ForChatRepo>();
		mockRedis = { publish: vi.fn().mockResolvedValue(1) };
		core = new ChatCore(mockRepo, mockRedis as never);
	});

	describe('getGuestChats', () => {
		it('debe validar la address del guest y delegar al repo', async () => {
			const summary = mockChatSummary();
			mockRepo.findGuestChats.mockResolvedValue([summary]);

			const result = await core.getGuestChats(VALID_ADDRESS);

			expect(result).toEqual([summary]);
			expect(mockRepo.findGuestChats).toHaveBeenCalledWith(VALID_ADDRESS);
		});

		it('debe lanzar BadRequestException con address inválida', () => {
			expect(() => core.getGuestChats(INVALID_SHORT)).toThrow(BadRequestException);
			expect(mockRepo.findGuestChats).not.toHaveBeenCalled();
		});
	});

	describe('getHostChats', () => {
		it('debe validar la address del host y delegar al repo', async () => {
			mockRepo.findHostChats.mockResolvedValue([]);

			await core.getHostChats(VALID_ADDRESS);

			expect(mockRepo.findHostChats).toHaveBeenCalledWith(VALID_ADDRESS);
		});

		it('debe lanzar BadRequestException con address inválida', () => {
			expect(() => core.getHostChats(INVALID_SHORT)).toThrow(BadRequestException);
		});
	});

	describe('getMessages', () => {
		it('debe validar la address del guest y delegar al repo', async () => {
			const msg = mockMessage();
			mockRepo.findMessages.mockResolvedValue([msg]);

			const result = await core.getMessages(VALID_ADDRESS, 1);

			expect(result).toEqual([msg]);
			expect(mockRepo.findMessages).toHaveBeenCalledWith(VALID_ADDRESS, 1);
		});

		it('debe lanzar BadRequestException con address inválida', () => {
			expect(() => core.getMessages(INVALID_SHORT, 1)).toThrow(BadRequestException);
		});
	});

	describe('sendMessage', () => {
		const input: SendMessageInput = {
			propertyId: 1,
			guest: VALID_ADDRESS,
			sender: VALID_ADDRESS_2,
			content: 'Hola, ¿está disponible?',
		};

		it('debe guardar, buscar último mensaje y publicar en Redis', async () => {
			const msg = mockMessage({
				content: input.content,
				sender: { owner: VALID_ADDRESS_2, name: 'Host' },
			});
			mockRepo.findLastMessage.mockResolvedValue(msg);

			const result = await core.sendMessage(input);

			expect(mockRepo.save).toHaveBeenCalledWith(input);
			expect(mockRepo.findLastMessage).toHaveBeenCalledWith(
				input.guest,
				input.propertyId,
			);
			expect(mockRedis.publish).toHaveBeenCalledWith(
				'chat:1:GAk7zcuMHh8XkHSFdWtt4vtiJZPp8MYadiET9KmEvixi',
				JSON.stringify(msg),
			);
			expect(result).toEqual(msg);
		});

		it('debe lanzar BadRequestException si el contenido está vacío', async () => {
			await expect(core.sendMessage({ ...input, content: '   ' })).rejects.toThrow(
				BadRequestException,
			);
			expect(mockRepo.save).not.toHaveBeenCalled();
		});

		it('debe lanzar BadRequestException si la address del guest es inválida', async () => {
			await expect(core.sendMessage({ ...input, guest: INVALID_SHORT })).rejects.toThrow(
				BadRequestException,
			);
		});

		it('debe lanzar BadRequestException si la address del sender es inválida', async () => {
			await expect(core.sendMessage({ ...input, sender: INVALID_SHORT })).rejects.toThrow(
				BadRequestException,
			);
		});

		it('debe lanzar InternalServerErrorException si findLastMessage retorna null', async () => {
			mockRepo.findLastMessage.mockResolvedValue(null);

			await expect(core.sendMessage(input)).rejects.toThrow(InternalServerErrorException);
			expect(mockRepo.save).toHaveBeenCalled();
		});
	});

	describe('markAsRead', () => {
		it('debe validar addresses y delegar al repo', async () => {
			await core.markAsRead(VALID_ADDRESS, 1, VALID_ADDRESS_2);

			expect(mockRepo.markMessagesAsRead).toHaveBeenCalledWith(
				VALID_ADDRESS,
				1,
				VALID_ADDRESS_2,
			);
		});

		it('debe lanzar BadRequestException con guest inválido', async () => {
			await expect(core.markAsRead(INVALID_SHORT, 1, VALID_ADDRESS)).rejects.toThrow(
				BadRequestException,
			);
		});

		it('debe lanzar BadRequestException con reader inválido', async () => {
			await expect(core.markAsRead(VALID_ADDRESS, 1, INVALID_SHORT)).rejects.toThrow(
				BadRequestException,
			);
		});
	});
});
