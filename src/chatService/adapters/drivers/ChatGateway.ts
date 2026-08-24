import { Inject } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
	ConnectedSocket,
	MessageBody,
	OnGatewayInit,
	SubscribeMessage,
	WebSocketGateway,
	WebSocketServer,
	WsException,
} from '@nestjs/websockets';
import jwt from 'jsonwebtoken';
import { JwksClient } from 'jwks-rsa';
import { Server, Socket } from 'socket.io';

import { UserRepo } from '@/src/usersService/adapters/drivens/UsersRepo.js';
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

	private readonly jwksClient: JwksClient;

	constructor(
		@Inject(FOR_MANAGING_CHAT)
		private readonly core: ForManagingChat,
		private readonly config: ConfigService,
		private readonly userRepo: UserRepo,
	) {
		const environmentId = this.config.getOrThrow<string>('DYNAMIC_ENVIRONMENT_ID');
		this.jwksClient = new JwksClient({
			jwksUri: `https://app.dynamicauth.com/api/v0/sdk/${environmentId}/.well-known/jwks`,
			cache: true,
			rateLimit: true,
			cacheMaxEntries: 5,
			cacheMaxAge: 600_000,
		});
	}

	afterInit(server: Server) {
		server.use((socket: SocketWithUser, next) => {
			const token = socket.handshake.auth?.token;
			if (!token) {
				next(new Error('Unauthorized'));
				return;
			}
			this.verifyDynamicToken(token)
				.then(address => {
					socket.data.user = { address };
					next();
				})
				.catch(() => next(new Error('Unauthorized')));
		});
	}

	/**
	 * Verifica el JWT de Dynamic Labs (RS256 / JWKS) replicando la estrategia
	 * `dynamic-jwt` existente: scope `user:basic` + usuario existente en DB.
	 * Devuelve la wallet del usuario (`user.owner`).
	 */
	private async verifyDynamicToken(token: string): Promise<string> {
		const environmentId = this.config.getOrThrow<string>('DYNAMIC_ENVIRONMENT_ID');
		const key = await this.jwksClient.getSigningKey();
		const payload = jwt.verify(token, key.getPublicKey(), {
			algorithms: ['RS256'],
			issuer: `app.dynamicauth.com/${environmentId}`,
		}) as {
			scope?: string;
			email?: string;
			verified_credentials?: { address?: string };
		};

		if (!(payload.scope ?? '').split(' ').includes('user:basic')) {
			throw new Error('Authentication incomplete');
		}

		const user = payload.email
			? await this.userRepo.findOne({ email: payload.email })
			: await this.userRepo.findOne({
					owner: payload.verified_credentials?.address,
				});

		if (!user) {
			throw new Error('Usuario no existe');
		}

		return user.owner;
	}

	@SubscribeMessage('chat:join')
	async handleJoin(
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

		const conversation = await this.core.getConversation(data.conversationId);
		const isParticipant =
			conversation.guestId === userAddress || conversation.hostId === userAddress;

		if (!isParticipant) {
			throw new WsException('No eres parte de esta conversación');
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
			throw new WsException('No eres parte de esta conversación');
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
