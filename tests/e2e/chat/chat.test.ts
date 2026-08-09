import cookie from '@fastify/cookie';
import { Global, Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { APP_FILTER, APP_INTERCEPTOR, APP_PIPE } from '@nestjs/core';
import { JwtModule, JwtService } from '@nestjs/jwt';
import { FastifyAdapter, NestFastifyApplication } from '@nestjs/platform-fastify';
import { Test } from '@nestjs/testing';
import { TypeOrmModule } from '@nestjs/typeorm';
import type { StartedPostgreSqlContainer } from '@testcontainers/postgresql';
import type { StartedRedisContainer } from '@testcontainers/redis';
import { Redis } from 'ioredis';
import { ZodValidationPipe } from 'nestjs-zod';
import request from 'supertest';
import { DataSource } from 'typeorm';

import { HttpExceptionFilter } from '@/shared/filters/httpExceptionFilter.js';
import { RequestLoggerInterceptor } from '@/shared/interceptors/requestLogger.interceptor.js';
import { LoggerModule } from '@/shared/logger/logger.module.js';
import { RedisModule } from '@/shared/redis/redis.module.js';
import { STORAGE_SERVICE } from '@/shared/storage/storage.constants.js';
import { ChatModule } from '@/src/chatService/chatModule.js';
import { Message as MessageEntity } from '@/src/chatService/entities/message.entity.js';
import { HealthModule } from '@/src/health/health.module.js';
import { Property as PropertyEntity } from '@/src/propertiesService/entities/property.entity.js';
import { PropertiesModule } from '@/src/propertiesService/propertiesModule.js';
import { UsersStayke } from '@/src/usersService/entities/user.stayke.entity.js';
import { UsersModule } from '@/src/usersService/usersModule.js';
import {
	getConnectionConfig,
	startPgContainer,
	stopPgContainer,
} from '../../utils/test-container.js';
import {
	type RedisConnectionConfig,
	startRedis,
	stopRedis,
} from '../../utils/test-container.redis.js';

const HOOK_TIMEOUT = 60_000;

const mockStorageService = {
	buildPublicUrl: (key: string) => `https://mock.s3.amazonaws.com/${key}`,
	uploadImage: async () => 'properties/mock-uuid.jpg',
	replaceImage: async () => 'properties/mock-new-uuid.jpg',
	deleteImage: async () => {
		// mock — no-op for tests
	},
};

@Global()
@Module({
	providers: [{ provide: STORAGE_SERVICE, useValue: mockStorageService }],
	exports: [STORAGE_SERVICE],
})
class MockStorageModule {}

let app: NestFastifyApplication;
let dataSource: DataSource;
let pgContainer: StartedPostgreSqlContainer;
let redisContainer: StartedRedisContainer;
let redisConfig: RedisConnectionConfig;
let redisClient: Redis;
let jwtService: JwtService;

let guestWallet: string;
let hostWallet: string;
let guestToken: string;
let hostToken: string;
let propertyId: number;

beforeAll(async () => {
	pgContainer = await startPgContainer();

	const redis = await startRedis();
	redisContainer = redis.container;
	redisConfig = redis.config;

	process.env.JWT_SECRET = 'test-jwt-secret';
	process.env.REDIS_HOST = redisConfig.host;
	process.env.REDIS_PORT = String(redisConfig.port);
	process.env.REDIS_DB = String(redisConfig.db);

	guestWallet = 'GAk7zcuMHh8XkHSFdWtt4vtiJZPp8MYadiET9KmEvixi';
	hostWallet = '2qQusCyYK6Lv8wR2hi3ZNEEJgcTZnKYWo5kDMAZ61Aqj';

	redisClient = new Redis({
		host: redisConfig.host,
		port: redisConfig.port,
		db: redisConfig.db,
		lazyConnect: true,
	});
	await redisClient.connect();

	const moduleRef = await Test.createTestingModule({
		imports: [
			ConfigModule.forRoot({ isGlobal: true, cache: true }),
			TypeOrmModule.forRoot({
				...getConnectionConfig(pgContainer),
				autoLoadEntities: true,
			}),
			JwtModule.registerAsync({
				inject: [ConfigService],
				useFactory: (config: ConfigService) => ({
					secret: config.getOrThrow<string>('JWT_SECRET'),
					signOptions: { expiresIn: '15m' },
				}),
			}),
			MockStorageModule,
			LoggerModule,
			RedisModule,
			HealthModule,
			UsersModule,
			PropertiesModule,
			ChatModule,
		],
		providers: [
			{ provide: APP_PIPE, useClass: ZodValidationPipe },
			{ provide: APP_INTERCEPTOR, useClass: RequestLoggerInterceptor },
			{ provide: APP_FILTER, useClass: HttpExceptionFilter },
		],
	}).compile();

	app = moduleRef.createNestApplication<NestFastifyApplication>(new FastifyAdapter());
	await app.register(cookie as never);
	app.setGlobalPrefix('api/v1.0');
	await app.init();
	await app.getHttpAdapter().getInstance().ready();

	dataSource = app.get(DataSource);
	jwtService = app.get(JwtService);

	// Seed users
	const userRepo = dataSource.getRepository(UsersStayke);
	await userRepo.save([
		{
			owner: guestWallet,
			identity: guestWallet,
			reputation: guestWallet,
			deposited: '1000000',
			name: 'Guest',
			lastName: 'Test',
			dateOfBirth: '1990-01-01',
			isVerified: true,
		},
		{
			owner: hostWallet,
			identity: hostWallet,
			reputation: hostWallet,
			deposited: '1000000',
			name: 'Host',
			lastName: 'Test',
			dateOfBirth: '1990-01-01',
			isVerified: true,
		},
	]);

	// Seed property
	const propRepo = dataSource.getRepository(PropertyEntity);
	const property = await propRepo.save({
		hostId: hostWallet,
		propertyPda: hostWallet,
		title: 'Casa de prueba',
		description: 'Linda casa',
		propertyType: 'casa',
		countryCode: 'AR',
		city: 'Córdoba',
		state: 'Córdoba',
		address: 'Calle 123',
		latitude: -31.4,
		longitude: -64.2,
		maxGuest: 4,
		bedrooms: 2,
		bathrooms: 1,
		price: 5000,
		minNights: 1,
		maxNights: 30,
		checkinTime: '14:00',
		checkoutTime: '10:00',
		hashedValue: 'abc',
		imageKey: 'mock.jpg',
		isActive: true,
	});
	propertyId = property.id;

	// Generate JWT tokens
	guestToken = jwtService.sign({ address: guestWallet });
	hostToken = jwtService.sign({ address: hostWallet });
}, HOOK_TIMEOUT);

afterEach(async () => {
	await dataSource.query('DELETE FROM messages');
});

afterAll(async () => {
	await app?.close();
	await redisClient?.quit();
	await stopPgContainer(pgContainer);
	await stopRedis(redisContainer);
}, HOOK_TIMEOUT);

// ── Helpers ─────────────────────────────────────

function auth(token: string) {
	return { Authorization: `Bearer ${token}` };
}

type MessageSeed = {
	property?: { id: number };
	guest?: { owner: string };
	sender?: { owner: string };
	content?: string;
};

async function seedMessage(overrides: MessageSeed = {}): Promise<MessageEntity> {
	const repo = dataSource.getRepository(MessageEntity);
	return await repo.save({
		property: { id: propertyId },
		guest: { owner: guestWallet },
		sender: { owner: guestWallet },
		content: 'Mensaje de prueba',
		...overrides,
	} as MessageEntity);
}

// ── Tests ───────────────────────────────────────

describe('POST /api/v1.0/chat/:propertyId/messages', () => {
	it('debe enviar un mensaje como guest', async () => {
		const res = await request(app.getHttpServer())
			.post(`/api/v1.0/chat/${propertyId}/messages`)
			.set(auth(guestToken))
			.send({ guest: guestWallet, content: 'Hola, ¿está disponible?' })
			.expect(201);

		expect(res.body.status).toBe(true);
		expect(res.body.data.content).toBe('Hola, ¿está disponible?');
		expect(res.body.data.sender.owner).toBe(guestWallet);
		expect(res.body.data.property.id).toBe(propertyId);
	});

	it('debe enviar un mensaje como host', async () => {
		const res = await request(app.getHttpServer())
			.post(`/api/v1.0/chat/${propertyId}/messages`)
			.set(auth(hostToken))
			.send({ guest: guestWallet, content: 'Sí, está disponible!' })
			.expect(201);

		expect(res.body.status).toBe(true);
		expect(res.body.data.sender.owner).toBe(hostWallet);
		expect(res.body.data.content).toBe('Sí, está disponible!');
	});

	it('debe rechazar contenido vacío', async () => {
		await request(app.getHttpServer())
			.post(`/api/v1.0/chat/${propertyId}/messages`)
			.set(auth(guestToken))
			.send({ guest: guestWallet, content: '   ' })
			.expect(400);
	});

	it('debe rechazar address de guest inválida', async () => {
		await request(app.getHttpServer())
			.post(`/api/v1.0/chat/${propertyId}/messages`)
			.set(auth(guestToken))
			.send({ guest: 'invalid', content: 'Hola' })
			.expect(400);
	});

	it('debe rechazar sin token', async () => {
		await request(app.getHttpServer())
			.post(`/api/v1.0/chat/${propertyId}/messages`)
			.send({ guest: guestWallet, content: 'Hola' })
			.expect(401);
	});
});

describe('GET /api/v1.0/chat/guest', () => {
	it('debe retornar los chats del guest', async () => {
		await seedMessage();

		const res = await request(app.getHttpServer())
			.get('/api/v1.0/chat/guest')
			.set(auth(guestToken))
			.expect(200);

		expect(res.body.status).toBe(true);
		expect(res.body.data).toHaveLength(1);
		expect(res.body.data[0]).toMatchObject({
			propertyId,
			propertyTitle: 'Casa de prueba',
			guestOwner: guestWallet,
		});
		expect(res.body.data[0].unreadCount).toBe(0);
	});

	it('debe retornar lista vacía si no hay chats', async () => {
		const res = await request(app.getHttpServer())
			.get('/api/v1.0/chat/guest')
			.set(auth(guestToken))
			.expect(200);

		expect(res.body.data).toEqual([]);
	});
});

describe('GET /api/v1.0/chat/host', () => {
	it('debe retornar los chats del host', async () => {
		await seedMessage();

		const res = await request(app.getHttpServer())
			.get('/api/v1.0/chat/host')
			.set(auth(hostToken))
			.expect(200);

		expect(res.body.status).toBe(true);
		expect(res.body.data).toHaveLength(1);
		expect(res.body.data[0].propertyId).toBe(propertyId);
	});
});

describe('GET /api/v1.0/chat/:propertyId/messages', () => {
	it('debe retornar los mensajes de una conversación', async () => {
		await seedMessage({ content: 'Primer mensaje' });
		await seedMessage({ content: 'Segundo mensaje' });

		const res = await request(app.getHttpServer())
			.get(`/api/v1.0/chat/${propertyId}/messages?guest=${guestWallet}`)
			.set(auth(guestToken))
			.expect(200);

		expect(res.body.data).toHaveLength(2);
		expect(res.body.data[0].content).toBe('Primer mensaje');
		expect(res.body.data[1].content).toBe('Segundo mensaje');
	});
});

describe('PATCH /api/v1.0/chat/:propertyId/read', () => {
	it('debe marcar como leídos los mensajes del otro participante', async () => {
		await seedMessage({
			sender: { owner: hostWallet },
			content: 'Hola desde el host',
		});
		await seedMessage({
			sender: { owner: guestWallet },
			content: 'Hola soy el guest',
		});

		// El guest marca como leídos los mensajes del host
		await request(app.getHttpServer())
			.patch(`/api/v1.0/chat/${propertyId}/read?guest=${guestWallet}`)
			.set(auth(guestToken))
			.expect(200);

		// Verificamos que el mensaje del host tenga readAt, pero el del guest no
		const repo = dataSource.getRepository(MessageEntity);
		const all = await repo.find({
			where: {
				property: { id: propertyId },
				guest: { owner: guestWallet },
			},
			order: { created_at: 'ASC' },
		});

		expect(all[0].readAt).not.toBeNull(); // host → guest: leído
		expect(all[1].readAt).toBeNull(); // guest → host: no leído (el host no marcó)
	});
});

describe('GET /api/v1.0/chat/:propertyId/subscribe (SSE)', () => {
	it('debe recibir un mensaje publicado por Redis en el stream SSE', () => {
		return new Promise<void>((resolve, reject) => {
			const channel = `chat:${propertyId}:${guestWallet}`;
			const timeout = setTimeout(() => {
				reject(new Error('Timeout: no se recibió mensaje SSE'));
			}, 5000);

			request(app.getHttpServer())
				.get(`/api/v1.0/chat/${propertyId}/subscribe?guest=${guestWallet}`)
				.set(auth(guestToken))
				.buffer(false)
				.parse((res, callback) => {
					res.setEncoding('utf8');
					let raw = '';

					res.on('data', (chunk: string) => {
						raw += chunk;

						if (raw.includes('"Hola desde Redis"')) {
							clearTimeout(timeout);
							expect(raw).toContain('data:');
							expect(raw).toContain('Hola desde Redis');
							resolve();
						}
					});

					res.on('error', reject);

					callback(null, res);
				})
				.end(() => {
					// suportest requires a callback; SSE stream stays open
				});

			setTimeout(async () => {
				await redisClient.publish(
					channel,
					JSON.stringify({ content: 'Hola desde Redis' }),
				);
			}, 500);
		});
	});
});
