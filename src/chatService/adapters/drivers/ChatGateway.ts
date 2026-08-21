import { Inject } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import {
	ConnectedSocket,
	MessageBody,
	OnGatewayInit,
	SubscribeMessage,
	WebSocketGateway,
	WebSocketServer,
	WsException,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';

import type { ForManagingChat } from '../../ports/drivers/ForManagingChat.js';
import { FOR_MANAGING_CHAT } from '../../tokens.js';

interface SocketWithUser extends Socket {
	data: {
		user?: { address: string };
	};
}

@WebSocketGateway({
	cors: {
		origin: '*',
	},
})
export class ChatGateway implements OnGatewayInit {
	@WebSocketServer()
	server!: Server;

	constructor(
		@Inject(FOR_MANAGING_CHAT)
		private readonly core: ForManagingChat,
		private readonly jwtService: JwtService,
	) {}

	afterInit(server: Server) {
		server.use((socket: SocketWithUser, next) => {
			const token = socket.handshake.auth?.token;
			try {
				const payload = this.jwtService.verify(token);
				socket.data.user = { address: payload.address };
				next();
			} catch {
				next(new Error('Unauthorized'));
			}
		});
	}

	@SubscribeMessage('chat:join')
	async handleJoin(
		@MessageBody() data: { conversationId: number },
		@ConnectedSocket() client: SocketWithUser,
	) {
		if (!data?.conversationId || data.conversationId <= 0) {
			throw new WsException('conversationId inválido');
		}

		const conversation = await this.core.getConversation(data.conversationId);

		const userAddress = client.data.user?.address;
		if (!userAddress) {
			throw new WsException('No autenticado');
		}
		const isParticipant =
			conversation.guestId === userAddress || conversation.hostId === userAddress;

		if (!isParticipant) {
			throw new WsException('No sos parte de esta conversación');
		}

		await client.join(`conversation:${data.conversationId}`);
	}

	@SubscribeMessage('chat:send')
	async handleSendMessage(
		@MessageBody() data: { conversationId: number; content: string },
		@ConnectedSocket() client: SocketWithUser,
	) {
		if (!data?.conversationId || data.conversationId <= 0) {
			throw new WsException('conversationId inválido');
		}
		if (!data.content || data.content.trim().length === 0) {
			throw new WsException('El mensaje no puede estar vacío');
		}

		const conversation = await this.core.getConversation(data.conversationId);
		const userAddress = client.data.user?.address;
		if (!userAddress) {
			throw new WsException('No autenticado');
		}
		const isParticipant =
			conversation.guestId === userAddress || conversation.hostId === userAddress;

		if (!isParticipant) {
			throw new WsException('No sos parte de esta conversación');
		}

		const message = await this.core.sendMessage(
			data.conversationId,
			userAddress,
			data.content,
		);

		this.server.to(`conversation:${data.conversationId}`).emit('chat:new', message);
	}

	@SubscribeMessage('chat:read')
	async handleRead(
		@MessageBody() data: { conversationId: number },
		@ConnectedSocket() client: SocketWithUser,
	) {
		if (!data?.conversationId || data.conversationId <= 0) {
			throw new WsException('conversationId inválido');
		}

		const userAddress = client.data.user?.address;
		if (!userAddress) {
			throw new WsException('No autenticado');
		}

		await this.core.markMessagesAsRead(data.conversationId, userAddress);

		this.server.to(`conversation:${data.conversationId}`).emit('chat:read', {
			conversationId: data.conversationId,
			readBy: userAddress,
		});
	}
}
