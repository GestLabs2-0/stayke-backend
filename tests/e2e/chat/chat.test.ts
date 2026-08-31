import type { AddressInfo } from 'node:net';

import { Global, Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { APP_FILTER, APP_INTERCEPTOR, APP_PIPE } from '@nestjs/core';
import { FastifyAdapter, NestFastifyApplication } from '@nestjs/platform-fastify';
import { Test } from '@nestjs/testing';
import { TypeOrmModule } from '@nestjs/typeorm';
import type { StartedPostgreSqlContainer } from '@testcontainers/postgresql';
import jwt from 'jsonwebtoken';
import { ZodValidationPipe } from 'nestjs-zod';
import { io, type Socket } from 'socket.io-client';
import request from 'supertest';
import { DataSource } from 'typeorm';

import { HttpExceptionFilter } from '@/shared/filters/httpExceptionFilter.js';
import { RequestLoggerInterceptor } from '@/shared/interceptors/requestLogger.interceptor.js';
import { LoggerModule } from '@/shared/logger/logger.module.js';
import { STORAGE_SERVICE } from '@/shared/storage/storage.constants.js';
import { StrategiesModule } from '@/shared/strategies/strategies.module.js';
import { ChatModule } from '@/src/chatService/chatModule.js';
import { Conversation } from '@/src/chatService/entities/conversation.entity.js';
import { Message } from '@/src/chatService/entities/message.entity.js';
import { Property } from '@/src/propertiesService/entities/property.entity.js';
import { UsersStayke } from '@/src/usersService/entities/user.entity.js';
import {
	getConnectionConfig,
	startPgContainer,
	stopPgContainer,
} from '../../utils/test-container.js';
import { DYNAMIC_JWT_PRIVATE_KEY } from '../utils/dynamic-auth.js';

const HOOK_TIMEOUT = 60_000;

// Mockea jwks-rsa con el par RSA FIJO compartido (utils/dynamic-auth.js) para
// que firma y verificación nunca se desincronicen bajo forks reutilizados.
vi.mock('jwks-rsa', async () => {
	const { createJwksRsaMock } = await import('../utils/dynamic-auth.js');
	return createJwksRsaMock();
});

const mockStorageService = {
	buildPublicUrl: (key: string) => `https://mock.s3.amazonaws.com/${key}`,
	uploadImage: async () => 'properties/mock-uuid.jpg',
	replaceImage: async () => 'properties/mock-new-uuid.jpg',
	deleteImage: async () => {
		// mock
	},
};

@Global()
@Module({
	providers: [{ provide: STORAGE_SERVICE, useValue: mockStorageService }],
	exports: [STORAGE_SERVICE],
})
class MockStorageModule {}

const GUEST_ADDRESS = 'GAk7zcuMHh8XkHSFdWtt4vtiJZPp8MYadiET9KmEvixi';
const HOST_ADDRESS = '2qQusCyYK6Lv8wR2hi3ZNEEJgcTZnKYWo5kDMAZ61Aqj';
const INTRUDER_ADDRESS = '8nkD1kUfCzbXmE3EGbrYiuLGx3YNrQQWLA5Af2AJAsBH';

const DYNAMIC_ENV_ID = 'test-environment-id';

let app: NestFastifyApplication;
let dataSource: DataSource;
let pgContainer: StartedPostgreSqlContainer;
let wsUrl: string;
let activeSockets: Socket[] = [];

const signJwt = (address: string): string =>
	jwt.sign(
		{
			sub: address,
			iss: `app.dynamicauth.com/${DYNAMIC_ENV_ID}`,
			scope: 'user:basic',
			verified_credentials: {
				address,
				chain: 'solana',
				id: 'test-credential',
				wallet_name: 'test-wallet',
			},
		},
		DYNAMIC_JWT_PRIVATE_KEY,
		{ algorithm: 'RS256', expiresIn: '1h' },
	);

const GUEST_TOKEN = signJwt(GUEST_ADDRESS);
const HOST_TOKEN = signJwt(HOST_ADDRESS);
const INTRUDER_TOKEN = signJwt(INTRUDER_ADDRESS);

beforeAll(async () => {
	pgContainer = await startPgContainer();

	process.env.DYNAMIC_ENVIRONMENT_ID = DYNAMIC_ENV_ID;

	const moduleRef = await Test.createTestingModule({
		imports: [
			ConfigModule.forRoot({ isGlobal: true, cache: true }),
			TypeOrmModule.forRoot({
				...getConnectionConfig(pgContainer),
				autoLoadEntities: true,
			}),
			TypeOrmModule.forFeature([Property, UsersStayke]),
			LoggerModule,
			StrategiesModule,
			MockStorageModule,
			ChatModule,
		],
		providers: [
			{ provide: APP_PIPE, useClass: ZodValidationPipe },
			{ provide: APP_INTERCEPTOR, useClass: RequestLoggerInterceptor },
			{ provide: APP_FILTER, useClass: HttpExceptionFilter },
		],
	}).compile();

	app = moduleRef.createNestApplication<NestFastifyApplication>(new FastifyAdapter());
	app.setGlobalPrefix('api/v1.0');
	await app.init();
	await app.getHttpAdapter().getInstance().ready();

	// Necesario para que socket.io-client pueda conectarse por URL real
	await app.listen(0);
	const addressInfo = app.getHttpServer().address() as AddressInfo;
	wsUrl = `http://localhost:${addressInfo.port}`;

	dataSource = app.get(DataSource);
}, HOOK_TIMEOUT);

afterEach(async () => {
	for (const socket of activeSockets) {
		socket.disconnect();
	}
	activeSockets = [];

	await dataSource.query('DELETE FROM messages');
	await dataSource.query('DELETE FROM conversations');
	await dataSource.query('DELETE FROM properties');
	await dataSource.query('DELETE FROM users');
});

beforeEach(async () => {
	await seedUser(GUEST_ADDRESS);
	await seedUser(HOST_ADDRESS);
	await seedUser(INTRUDER_ADDRESS);
});

afterAll(async () => {
	await app?.close();
	await stopPgContainer(pgContainer);
}, HOOK_TIMEOUT);

// --- Helpers ---

async function createConversation(
	token: string,
	hostId: string,
	propertyId?: number,
): Promise<number> {
	const body: Record<string, unknown> = { hostId };
	if (propertyId !== undefined) body.propertyId = propertyId;

	const res = await request(app.getHttpServer())
		.post('/api/v1.0/chat/conversations')
		.set('Authorization', `Bearer ${token}`)
		.send(body)
		.expect(201);

	return res.body.data.id;
}

async function seedUser(owner: string): Promise<void> {
	const repo = dataSource.getRepository(UsersStayke);
	await repo.save({
		owner,
		identity: null,
		reputation: owner,
		userProfile: owner,
		deposited: 0,
		lending: 0,
		staked: 0,
		isVerified: false,
		diditSessionStatus: 'Not Started',
		listings: 0,
		activeStay: null,
		name: 'Test',
		lastName: 'User',
		phone: '1234567890',
		address: 'Calle Falsa 123',
		country: 'AR',
		dateOfBirth: '1995-06-15',
		email: `${owner.slice(0, 20)}@example.com`,
	} as unknown as UsersStayke);
}

async function seedProperty(hostId: string): Promise<number> {
	await seedUser(hostId);
	const res = await dataSource.query(
		`INSERT INTO properties (host_id, pda, title, description, property_type, country_code, city, state, address, latitude, longitude, max_guest, bedrooms, bathrooms, price, min_nights, max_nights, checkin_time, checkout_time, house_rules, hashed_value, is_active, image_key, created_at, updated_at)
		 VALUES ($1, $2, 'Casa test', 'descripcion', 'casa', 'AR', 'Mar del Plata', 'Buenos Aires', 'Av 123', 0, 0, 2, 1, 1, 100, 1, 30, '14:00', '10:00', '', 'hash', true, 'key', now(), now())
		 RETURNING id`,
		[hostId, hostId],
	);
	return res[0].id;
}

async function seedMessage(
	conversationId: number,
	senderId: string,
	content: string,
): Promise<void> {
	await dataSource.query(
		`INSERT INTO messages (conversation_id, sender_id, content, read_at, created_at, updated_at)
		 VALUES ($1, $2, $3, NULL, now(), now())`,
		[conversationId, senderId, content],
	);
}

const sleep = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

function connectSocket(token?: string): Promise<Socket> {
	return new Promise((resolve, reject) => {
		const socket = io(wsUrl, {
			auth: token ? { token } : undefined,
			transports: ['websocket'],
		});
		socket.on('connect', () => {
			activeSockets.push(socket);
			resolve(socket);
		});
		socket.on('connect_error', reject);
		setTimeout(() => reject(new Error('connect timeout')), 5000);
	});
}

function waitForEvent<T>(socket: Socket, event: string, timeoutMs = 3000): Promise<T> {
	return new Promise((resolve, reject) => {
		const timer = setTimeout(() => {
			socket.off(event);
			reject(new Error(`timeout esperando ${event}`));
		}, timeoutMs);
		socket.once(event, (data: T) => {
			clearTimeout(timer);
			resolve(data);
		});
	});
}

function waitForException(socket: Socket, timeoutMs = 3000): Promise<unknown> {
	return new Promise((resolve, reject) => {
		const timer = setTimeout(() => {
			socket.off('exception');
			reject(new Error('timeout esperando exception'));
		}, timeoutMs);
		socket.once('exception', (err: unknown) => {
			clearTimeout(timer);
			resolve(err);
		});
	});
}

// ============================================================
// HTTP — Conversaciones
// ============================================================

describe('POST /api/v1.0/chat/conversations', () => {
	it('debe crear una conversación con JWT válido', async () => {
		const res = await request(app.getHttpServer())
			.post('/api/v1.0/chat/conversations')
			.set('Authorization', `Bearer ${GUEST_TOKEN}`)
			.send({ hostId: HOST_ADDRESS })
			.expect(201);

		expect(res.body.status).toBe(true);
		expect(res.body.data).toMatchObject({
			guestId: GUEST_ADDRESS,
			hostId: HOST_ADDRESS,
			propertyId: null,
		});
		expect(res.body.data.id).toBeGreaterThan(0);
	});

	it('debe rechazar sin token', async () => {
		await request(app.getHttpServer())
			.post('/api/v1.0/chat/conversations')
			.send({ hostId: HOST_ADDRESS })
			.expect(401);
	});

	it('debe retornar 409 si la conversación ya existe', async () => {
		await createConversation(GUEST_TOKEN, HOST_ADDRESS);

		await request(app.getHttpServer())
			.post('/api/v1.0/chat/conversations')
			.set('Authorization', `Bearer ${GUEST_TOKEN}`)
			.send({ hostId: HOST_ADDRESS })
			.expect(409);
	});

	it('debe retornar 409 si guestId === hostId', async () => {
		await request(app.getHttpServer())
			.post('/api/v1.0/chat/conversations')
			.set('Authorization', `Bearer ${GUEST_TOKEN}`)
			.send({ hostId: GUEST_ADDRESS })
			.expect(409);
	});

	it('debe retornar 400 con hostId inválido', async () => {
		await request(app.getHttpServer())
			.post('/api/v1.0/chat/conversations')
			.set('Authorization', `Bearer ${GUEST_TOKEN}`)
			.send({ hostId: 'invalid' })
			.expect(400);
	});
});

describe('GET /api/v1.0/chat/conversations', () => {
	it('debe listar las conversaciones del guest', async () => {
		const conversationId = await createConversation(GUEST_TOKEN, HOST_ADDRESS);

		const res = await request(app.getHttpServer())
			.get('/api/v1.0/chat/conversations')
			.set('Authorization', `Bearer ${GUEST_TOKEN}`)
			.expect(200);

		expect(res.body.data).toHaveLength(1);
		expect(res.body.data[0]).toMatchObject({ id: conversationId });
		expect(res.body.meta.total).toBe(1);
	});

	it('debe listar las conversaciones del host también', async () => {
		await createConversation(GUEST_TOKEN, HOST_ADDRESS);

		const res = await request(app.getHttpServer())
			.get('/api/v1.0/chat/conversations')
			.set('Authorization', `Bearer ${HOST_TOKEN}`)
			.expect(200);

		expect(res.body.data).toHaveLength(1);
		expect(res.body.meta.total).toBe(1);
	});

	it('debe rechazar sin token', async () => {
		await request(app.getHttpServer()).get('/api/v1.0/chat/conversations').expect(401);
	});
});

// ============================================================
// HTTP — Mensajes
// ============================================================

describe('GET /api/v1.0/chat/conversations/:id/messages', () => {
	it('debe retornar lista vacía cuando no hay mensajes', async () => {
		const conversationId = await createConversation(GUEST_TOKEN, HOST_ADDRESS);

		const res = await request(app.getHttpServer())
			.get(`/api/v1.0/chat/conversations/${conversationId}/messages`)
			.set('Authorization', `Bearer ${GUEST_TOKEN}`)
			.expect(200);

		expect(res.body.data).toEqual([]);
		expect(res.body.meta.total).toBe(0);
	});

	it('debe listar mensajes ordenados cronológicamente', async () => {
		const conversationId = await createConversation(GUEST_TOKEN, HOST_ADDRESS);
		await seedMessage(conversationId, GUEST_ADDRESS, 'Primero');
		await seedMessage(conversationId, HOST_ADDRESS, 'Segundo');

		const res = await request(app.getHttpServer())
			.get(`/api/v1.0/chat/conversations/${conversationId}/messages`)
			.set('Authorization', `Bearer ${GUEST_TOKEN}`)
			.expect(200);

		expect(res.body.data).toHaveLength(2);
		expect(res.body.data[0].content).toBe('Primero');
		expect(res.body.data[1].content).toBe('Segundo');
		expect(res.body.data[0].readAt).toBeNull();
	});

	it('debe retornar 404 si la conversación no existe', async () => {
		await request(app.getHttpServer())
			.get('/api/v1.0/chat/conversations/99999/messages')
			.set('Authorization', `Bearer ${GUEST_TOKEN}`)
			.expect(404);
	});

	it('debe rechazar sin token', async () => {
		await request(app.getHttpServer())
			.get('/api/v1.0/chat/conversations/1/messages')
			.expect(401);
	});
});

// ============================================================
// HTTP — Property tag
// ============================================================

describe('PATCH /api/v1.0/chat/conversations/:id/property', () => {
	it('debe actualizar el property tag', async () => {
		const conversationId = await createConversation(GUEST_TOKEN, HOST_ADDRESS);
		const propertyId = await seedProperty(HOST_ADDRESS);

		const res = await request(app.getHttpServer())
			.patch(`/api/v1.0/chat/conversations/${conversationId}/property`)
			.set('Authorization', `Bearer ${GUEST_TOKEN}`)
			.send({ propertyId })
			.expect(200);

		expect(res.body.data.propertyId).toBe(propertyId);
	});

	it('debe retornar 404 si la conversación no existe', async () => {
		await request(app.getHttpServer())
			.patch('/api/v1.0/chat/conversations/99999/property')
			.set('Authorization', `Bearer ${GUEST_TOKEN}`)
			.send({ propertyId: 42 })
			.expect(404);
	});
});

// ============================================================
// WebSocket
// ============================================================

describe('WebSocket ChatGateway', () => {
	it('debe rechazar la conexión sin token', async () => {
		const rejection = new Promise(resolve => {
			const socket = io(wsUrl, { transports: ['websocket'] });
			socket.on('connect', () => {
				socket.disconnect();
				resolve(new Error('No debería conectar sin token'));
			});
			socket.on('connect_error', err => resolve(err));
		});

		const err = await rejection;
		expect(err).toBeInstanceOf(Error);
		expect((err as Error).message).toBe('Unauthorized');
	});

	it('debe conectar guest y host y unirse a la misma room', async () => {
		const conversationId = await createConversation(GUEST_TOKEN, HOST_ADDRESS);
		const guest = await connectSocket(GUEST_TOKEN);
		const host = await connectSocket(HOST_TOKEN);

		guest.emit('chat:join', { conversationId });
		host.emit('chat:join', { conversationId });

		// Sin errores en un breve período = join OK
		const errorReceived = new Promise<boolean>(resolve => {
			guest.once('exception', () => resolve(true));
			host.once('exception', () => resolve(true));
			setTimeout(() => resolve(false), 300);
		});

		expect(await errorReceived).toBe(false);
	});

	it('debe rechazar el join de un intruso que no es parte', async () => {
		const conversationId = await createConversation(GUEST_TOKEN, HOST_ADDRESS);
		const intruder = await connectSocket(INTRUDER_TOKEN);

		const exception = waitForException(intruder);
		intruder.emit('chat:join', { conversationId });

		const err = await exception;
		expect(err).toMatchObject({
			status: 'error',
			message: 'No eres parte de esta conversación',
		});
	});

	it('debe rechazar el join a una conversación inexistente', async () => {
		const guest = await connectSocket(GUEST_TOKEN);

		const exception = waitForException(guest);
		guest.emit('chat:join', { conversationId: 99_999 });

		const err = await exception;
		expect(err).toMatchObject({ status: 'error' });
	});

	it('debe emitir chat:new a la room cuando el guest envía un mensaje', async () => {
		const conversationId = await createConversation(GUEST_TOKEN, HOST_ADDRESS);

		const guest = await connectSocket(GUEST_TOKEN);
		const host = await connectSocket(HOST_TOKEN);

		guest.emit('chat:join', { conversationId });
		host.emit('chat:join', { conversationId });
		await sleep(300);

		const received = waitForEvent<{
			id: number;
			content: string;
			senderId: string;
			readAt: string | null;
		}>(host, 'chat:new');
		guest.emit('chat:send', {
			conversationId,
			content: 'Hola host, consulta por la propiedad',
		});

		const message = await received;
		expect(message.content).toBe('Hola host, consulta por la propiedad');
		expect(message.senderId).toBe(GUEST_ADDRESS);
		expect(message.readAt).toBeNull();
	});

	it('debe emitir chat:new cuando el host responde', async () => {
		const conversationId = await createConversation(GUEST_TOKEN, HOST_ADDRESS);

		const guest = await connectSocket(GUEST_TOKEN);
		const host = await connectSocket(HOST_TOKEN);

		guest.emit('chat:join', { conversationId });
		host.emit('chat:join', { conversationId });
		await sleep(300);

		const received = waitForEvent<{ content: string }>(guest, 'chat:new');
		host.emit('chat:send', {
			conversationId,
			content: 'Hola guest, claro',
		});

		const message = await received;
		expect(message.content).toBe('Hola guest, claro');
	});

	it('debe rechazar chat:send con contenido vacío', async () => {
		const conversationId = await createConversation(GUEST_TOKEN, HOST_ADDRESS);
		const guest = await connectSocket(GUEST_TOKEN);
		guest.emit('chat:join', { conversationId });

		const exception = waitForException(guest);
		guest.emit('chat:send', { conversationId, content: '   ' });

		const err = await exception;
		expect(err).toMatchObject({ status: 'error' });
	});

	it('debe emitir chat:read y persistir readAt', async () => {
		const conversationId = await createConversation(GUEST_TOKEN, HOST_ADDRESS);
		await seedMessage(conversationId, HOST_ADDRESS, 'Mensaje del host');

		const guest = await connectSocket(GUEST_TOKEN);
		const host = await connectSocket(HOST_TOKEN);

		guest.emit('chat:join', { conversationId });
		host.emit('chat:join', { conversationId });
		await sleep(300);

		const readNotified = waitForEvent<{ conversationId: number; readBy: string }>(
			host,
			'chat:read',
		);
		guest.emit('chat:read', { conversationId });

		const data = await readNotified;
		expect(data.conversationId).toBe(conversationId);
		expect(data.readBy).toBe(GUEST_ADDRESS);

		const res = await request(app.getHttpServer())
			.get(`/api/v1.0/chat/conversations/${conversationId}/messages`)
			.set('Authorization', `Bearer ${HOST_TOKEN}`)
			.expect(200);

		expect(res.body.data[0].readAt).not.toBeNull();
	});
});
