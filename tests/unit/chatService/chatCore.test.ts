import {
	BadRequestException,
	ConflictException,
	ForbiddenException,
	NotFoundException,
} from '@nestjs/common';

import { ChatCore } from '@/src/chatService/app/chatCore.js';
import type { Conversation } from '@/src/chatService/app/schemas/Conversation.js';
import type { Message } from '@/src/chatService/app/schemas/Message.js';
import type { ForChatRepo } from '@/src/chatService/ports/drivens/ForChatRepo.js';
import type { StorageService } from '@/src/shared/storage/storage.port.js';
import { createMock, Mock } from '@/tests/utils/mock.js';

const VALID_ADDRESS = 'GAk7zcuMHh8XkHSFdWtt4vtiJZPp8MYadiET9KmEvixi';
const VALID_ADDRESS_2 = '2qQusCyYK6Lv8wR2hi3ZNEEJgcTZnKYWo5kDMAZ61Aqj';
const INVALID_SHORT = 'tooshort';

const mockConversation = (overrides: Partial<Conversation> = {}): Conversation => ({
	id: 1,
	guestId: VALID_ADDRESS,
	hostId: VALID_ADDRESS_2,
	propertyId: null,
	createdAt: new Date('2026-01-01T00:00:00Z'),
	updatedAt: new Date('2026-01-01T00:00:00Z'),
	...overrides,
});

const mockMessage = (overrides: Partial<Message> = {}): Message => ({
	id: 1,
	conversationId: 1,
	senderId: VALID_ADDRESS,
	content: 'Hola',
	readAt: null,
	createdAt: new Date('2026-01-01T00:00:00Z'),
	updatedAt: new Date('2026-01-01T00:00:00Z'),
	...overrides,
});

const mockStorage: StorageService = {
	uploadImage: async () => '',
	replaceImage: async () => '',
	deleteImage: async () => {
		// empty
	},
	buildPublicUrl: (key: string) => `https://cdn.stayke.test/${key}`,
};

describe('ChatCore', () => {
	let core: ChatCore;
	let mockRepo: Mock<ForChatRepo>;

	beforeEach(() => {
		mockRepo = createMock<ForChatRepo>();
		core = new ChatCore(mockRepo, mockStorage);
	});

	describe('createConversation', () => {
		it('debe crear y guardar una conversación sin propertyId', async () => {
			const conversation = mockConversation();
			mockRepo.findConversationBetween.mockResolvedValue(null);
			mockRepo.saveConversation.mockResolvedValue(conversation);

			const result = await core.createConversation(VALID_ADDRESS, VALID_ADDRESS_2);

			expect(result).toEqual(conversation);
			expect(mockRepo.findConversationBetween).toHaveBeenCalledWith(
				VALID_ADDRESS,
				VALID_ADDRESS_2,
			);
			expect(mockRepo.saveConversation).toHaveBeenCalledWith({
				guestId: VALID_ADDRESS,
				hostId: VALID_ADDRESS_2,
				propertyId: null,
			});
		});

		it('debe guardar con propertyId cuando se provee', async () => {
			const conversation = mockConversation({ propertyId: 42 });
			mockRepo.findConversationBetween.mockResolvedValue(null);
			mockRepo.saveConversation.mockResolvedValue(conversation);

			const result = await core.createConversation(VALID_ADDRESS, VALID_ADDRESS_2, 42);

			expect(result).toEqual(conversation);
			expect(mockRepo.saveConversation).toHaveBeenCalledWith({
				guestId: VALID_ADDRESS,
				hostId: VALID_ADDRESS_2,
				propertyId: 42,
			});
		});

		it('debe lanzar ConflictException si ya existe la conversación', async () => {
			mockRepo.findConversationBetween.mockResolvedValue(mockConversation());

			await expect(
				core.createConversation(VALID_ADDRESS, VALID_ADDRESS_2),
			).rejects.toThrow(ConflictException);

			expect(mockRepo.saveConversation).not.toHaveBeenCalled();
		});

		it('debe lanzar ConflictException si ya existe la conversación en orden inverso', async () => {
			mockRepo.findConversationBetween.mockResolvedValue(
				mockConversation({ guestId: VALID_ADDRESS_2, hostId: VALID_ADDRESS }),
			);

			await expect(
				core.createConversation(VALID_ADDRESS, VALID_ADDRESS_2),
			).rejects.toThrow(ConflictException);

			expect(mockRepo.saveConversation).not.toHaveBeenCalled();
		});

		it('debe lanzar ConflictException si guestId === hostId', async () => {
			await expect(core.createConversation(VALID_ADDRESS, VALID_ADDRESS)).rejects.toThrow(
				ConflictException,
			);

			expect(mockRepo.findConversationBetween).not.toHaveBeenCalled();
			expect(mockRepo.saveConversation).not.toHaveBeenCalled();
		});

		it('debe lanzar BadRequestException si guestId es inválido', async () => {
			await expect(
				core.createConversation(INVALID_SHORT, VALID_ADDRESS_2),
			).rejects.toThrow(BadRequestException);

			expect(mockRepo.saveConversation).not.toHaveBeenCalled();
		});

		it('debe lanzar BadRequestException si hostId es inválido', async () => {
			await expect(core.createConversation(VALID_ADDRESS, INVALID_SHORT)).rejects.toThrow(
				BadRequestException,
			);

			expect(mockRepo.saveConversation).not.toHaveBeenCalled();
		});
	});

	describe('updateConversationProperty', () => {
		it('debe actualizar el propertyId y guardar', async () => {
			const existing = mockConversation({ propertyId: null });
			const updated = mockConversation({ propertyId: 42 });
			mockRepo.findConversationById.mockResolvedValue(existing);
			mockRepo.saveConversation.mockResolvedValue(updated);

			const result = await core.updateConversationProperty(1, 42);

			expect(result).toEqual(updated);
			expect(mockRepo.saveConversation).toHaveBeenCalledWith({
				...existing,
				propertyId: 42,
			});
		});

		it('debe lanzar NotFoundException si la conversación no existe', async () => {
			mockRepo.findConversationById.mockResolvedValue(null);

			await expect(core.updateConversationProperty(999, 42)).rejects.toThrow(
				NotFoundException,
			);

			expect(mockRepo.saveConversation).not.toHaveBeenCalled();
		});
	});

	describe('listConversations', () => {
		it('debe retornar conversaciones con contactos públicos y total desde el repo', async () => {
			const conversation = {
				...mockConversation(),
				guest: {
					owner: VALID_ADDRESS,
					name: 'Guest',
					lastName: 'Uno',
					avatarUrl: 'avatars/g.png',
				},
				host: { owner: VALID_ADDRESS_2, name: 'Host', lastName: 'Dos', avatarUrl: null },
			};
			mockRepo.findConversationsByUser.mockResolvedValue([[conversation], 1]);

			const [result, total] = await core.listConversations(VALID_ADDRESS);

			expect(result[0]).toMatchObject({
				guestId: VALID_ADDRESS,
				hostId: VALID_ADDRESS_2,
				guest: {
					owner: VALID_ADDRESS,
					name: 'Guest',
					lastName: 'Uno',
					avatarUrl: 'https://cdn.stayke.test/avatars/g.png',
				},
				host: {
					owner: VALID_ADDRESS_2,
					name: 'Host',
					lastName: 'Dos',
					avatarUrl: null,
				},
			});
			expect(total).toBe(1);
			expect(mockRepo.findConversationsByUser).toHaveBeenCalledWith(
				VALID_ADDRESS,
				undefined,
				undefined,
			);
		});

		it('debe pasar limit y offset al repo', async () => {
			mockRepo.findConversationsByUser.mockResolvedValue([[], 0]);

			await core.listConversations(VALID_ADDRESS, 5, 10);

			expect(mockRepo.findConversationsByUser).toHaveBeenCalledWith(VALID_ADDRESS, 5, 10);
		});

		it('debe lanzar BadRequestException si userId es inválido', async () => {
			await expect(core.listConversations(INVALID_SHORT)).rejects.toThrow(
				BadRequestException,
			);

			expect(mockRepo.findConversationsByUser).not.toHaveBeenCalled();
		});
	});

	describe('getConversation', () => {
		it('debe retornar la conversación con contactos públicos si existe', async () => {
			const conversation = {
				...mockConversation(),
				guest: { owner: VALID_ADDRESS, name: 'Guest', lastName: 'Uno', avatarUrl: null },
				host: { owner: VALID_ADDRESS_2, name: 'Host', lastName: 'Dos', avatarUrl: null },
			};
			mockRepo.findConversationById.mockResolvedValue(conversation);

			const result = await core.getConversation(1);

			expect(result).toMatchObject({
				guestId: VALID_ADDRESS,
				hostId: VALID_ADDRESS_2,
				guest: { owner: VALID_ADDRESS, name: 'Guest', lastName: 'Uno', avatarUrl: null },
				host: { owner: VALID_ADDRESS_2, name: 'Host', lastName: 'Dos', avatarUrl: null },
			});
			expect(mockRepo.findConversationById).toHaveBeenCalledWith(1);
		});

		it('debe lanzar NotFoundException si no existe', async () => {
			mockRepo.findConversationById.mockResolvedValue(null);

			await expect(core.getConversation(999)).rejects.toThrow(NotFoundException);
		});
	});

	describe('sendMessage', () => {
		it('debe guardar el mensaje si el sender es guest (readAt null)', async () => {
			const conversation = mockConversation();
			const message = mockMessage({ senderId: VALID_ADDRESS });
			mockRepo.findConversationById.mockResolvedValue(conversation);
			mockRepo.saveMessage.mockResolvedValue(message);

			const result = await core.sendMessage(1, VALID_ADDRESS, 'Hola');

			expect(result).toEqual(message);
			expect(mockRepo.saveMessage).toHaveBeenCalledWith({
				conversationId: 1,
				senderId: VALID_ADDRESS,
				content: 'Hola',
				readAt: null,
			});
			expect(mockRepo.touchConversation).toHaveBeenCalledWith(1);
		});

		it('debe guardar el mensaje si el sender es host', async () => {
			const conversation = mockConversation();
			const message = mockMessage({ senderId: VALID_ADDRESS_2 });
			mockRepo.findConversationById.mockResolvedValue(conversation);
			mockRepo.saveMessage.mockResolvedValue(message);

			const result = await core.sendMessage(1, VALID_ADDRESS_2, 'Hola');

			expect(result).toEqual(message);
		});

		it('debe lanzar ForbiddenException si el sender no es parte', async () => {
			const conversation = mockConversation();
			mockRepo.findConversationById.mockResolvedValue(conversation);

			await expect(
				core.sendMessage(1, '8nkD1kUfCzbXmE3EGbrYiuLGx3YNrQQWLA5Af2AJAsBH', 'Hola'),
			).rejects.toThrow(ForbiddenException);

			expect(mockRepo.saveMessage).not.toHaveBeenCalled();
		});

		it('debe lanzar NotFoundException si la conversación no existe', async () => {
			mockRepo.findConversationById.mockResolvedValue(null);

			await expect(core.sendMessage(999, VALID_ADDRESS, 'Hola')).rejects.toThrow(
				NotFoundException,
			);

			expect(mockRepo.saveMessage).not.toHaveBeenCalled();
		});

		it('debe lanzar BadRequestException si senderId es inválido', async () => {
			await expect(core.sendMessage(1, INVALID_SHORT, 'Hola')).rejects.toThrow(
				BadRequestException,
			);

			expect(mockRepo.findConversationById).not.toHaveBeenCalled();
			expect(mockRepo.saveMessage).not.toHaveBeenCalled();
		});
	});

	describe('markMessagesAsRead', () => {
		it('debe llamar a repo.markAsRead si el usuario es parte', async () => {
			const conversation = mockConversation();
			mockRepo.findConversationById.mockResolvedValue(conversation);
			mockRepo.markAsRead.mockResolvedValue(undefined);

			await core.markMessagesAsRead(1, VALID_ADDRESS);

			expect(mockRepo.markAsRead).toHaveBeenCalledWith(1, VALID_ADDRESS);
		});

		it('debe lanzar ForbiddenException si el usuario no es parte', async () => {
			const conversation = mockConversation();
			mockRepo.findConversationById.mockResolvedValue(conversation);

			await expect(
				core.markMessagesAsRead(1, '8nkD1kUfCzbXmE3EGbrYiuLGx3YNrQQWLA5Af2AJAsBH'),
			).rejects.toThrow(ForbiddenException);

			expect(mockRepo.markAsRead).not.toHaveBeenCalled();
		});

		it('debe lanzar NotFoundException si la conversación no existe', async () => {
			mockRepo.findConversationById.mockResolvedValue(null);

			await expect(core.markMessagesAsRead(999, VALID_ADDRESS)).rejects.toThrow(
				NotFoundException,
			);

			expect(mockRepo.markAsRead).not.toHaveBeenCalled();
		});
	});
});
