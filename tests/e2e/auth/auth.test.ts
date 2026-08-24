import { generateKeyPairSync } from 'node:crypto';

import cookie from '@fastify/cookie';
import { Global, Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { APP_FILTER, APP_INTERCEPTOR, APP_PIPE } from '@nestjs/core';
import { FastifyAdapter, NestFastifyApplication } from '@nestjs/platform-fastify';
import { Test } from '@nestjs/testing';
import { TypeOrmModule } from '@nestjs/typeorm';
import {
	createSignableMessage,
	generateKeyPairSigner,
	getBase58Decoder,
	type KeyPairSigner,
} from '@solana/kit';
import type { StartedPostgreSqlContainer } from '@testcontainers/postgresql';
import type { StartedRedisContainer } from '@testcontainers/redis';
import { Redis } from 'ioredis';
import jwt from 'jsonwebtoken';
import { ZodValidationPipe } from 'nestjs-zod';
import request from 'supertest';
import { DataSource } from 'typeorm';

import { HttpExceptionFilter } from '@/shared/filters/httpExceptionFilter.js';
import { RequestLoggerInterceptor } from '@/shared/interceptors/requestLogger.interceptor.js';
import { LoggerModule } from '@/shared/logger/logger.module.js';
import { STORAGE_SERVICE } from '@/shared/storage/storage.constants.js';
import { AuthModule } from '@/src/authService/authModule.js';
import { HealthModule } from '@/src/health/health.module.js';
import { UsersStayke } from '@/src/usersService/entities/user.entity.js';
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
import { DYNAMIC_JWT_PRIVATE_KEY } from '../utils/dynamic-auth.js';

const HOOK_TIMEOUT = 60_000;

const DYNAMIC_ENV_ID = 'test-environment-id';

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

let app: NestFastifyApplication;
let dataSource: DataSource;
let pgContainer: StartedPostgreSqlContainer;
let redisContainer: StartedRedisContainer;
let redisConfig: RedisConnectionConfig;
let testSigner: KeyPairSigner;
let redisClient: Redis;

beforeAll(async () => {
	pgContainer = await startPgContainer();

	const redis = await startRedis();
	redisContainer = redis.container;
	redisConfig = redis.config;

	process.env.JWT_SECRET = 'test-jwt-secret';
	process.env.DYNAMIC_ENVIRONMENT_ID = DYNAMIC_ENV_ID;
	process.env.REDIS_HOST = redisConfig.host;
	process.env.REDIS_PORT = String(redisConfig.port);
	process.env.REDIS_DB = String(redisConfig.db);

	testSigner = await generateKeyPairSigner();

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
			LoggerModule,
			HealthModule,
			MockStorageModule,
			UsersModule,
			AuthModule,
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
}, HOOK_TIMEOUT);

afterEach(async () => {
	await dataSource.query('DELETE FROM users');
	await redisClient.flushdb();
});

afterAll(async () => {
	await app?.close();
	await redisClient?.quit();
	await stopPgContainer(pgContainer);
	await stopRedis(redisContainer);
}, HOOK_TIMEOUT);

async function seedTestUser(overrides: Partial<UsersStayke> = {}): Promise<UsersStayke> {
	const repo = dataSource.getRepository(UsersStayke);
	return await repo.save({
		owner: testSigner.address,
		identity: '',
		reputation: '',
		userProfile: '',
		deposited: 0,
		lending: 0,
		staked: 0,
		isVerified: false,
		listings: null,
		activeStay: null,
		name: 'Test',
		lastName: 'User',
		phone: '1234567890',
		address: 'Calle Falsa 123',
		country: 'AR',
		dateOfBirth: '1995-06-15',
		email: 'test@example.com',
		...overrides,
	} as UsersStayke);
}

async function signMessage(message: string): Promise<string> {
	const signable = createSignableMessage(message);
	const [dict] = await testSigner.signMessages([signable]);
	const sigBytes = dict[testSigner.address];
	return getBase58Decoder().decode(sigBytes);
}

function extractCookies(res: request.Response): string[] {
	const raw = res.headers['set-cookie'];
	if (!raw) return [];
	return Array.isArray(raw) ? raw : [raw];
}

// Firma un token "Dynamic" local con la clave privada del par RSA de prueba.
// El JwtStrategyDynamic lo valida contra el JWKS mockeado (clave pública).
function signDynamicToken(): string {
	return jwt.sign(
		{
			sub: testSigner.address,
			iss: `app.dynamicauth.com/${DYNAMIC_ENV_ID}`,
			scope: 'user:basic',
			verified_credentials: {
				address: testSigner.address,
				chain: 'solana',
				id: 'test-credential',
				wallet_name: 'test-wallet',
			},
		},
		DYNAMIC_JWT_PRIVATE_KEY,
		{ algorithm: 'RS256', expiresIn: '1h' },
	);
}

describe('POST /auth/nonce', () => {
	it('should return a nonce for a valid Solana address', async () => {
		const res = await request(app.getHttpServer())
			.post('/api/v1.0/auth/nonce')
			.send({ address: testSigner.address })
			.expect(200);

		expect(res.body.status).toBe(true);
		expect(res.body.data.message).toMatch(/^Stayke Auth - Nonce: \d+$/);
		expect(res.body.data.expiresAt).toBeDefined();
	});

	it('should return the same nonce on subsequent requests', async () => {
		const first = await request(app.getHttpServer())
			.post('/api/v1.0/auth/nonce')
			.send({ address: testSigner.address });

		const second = await request(app.getHttpServer())
			.post('/api/v1.0/auth/nonce')
			.send({ address: testSigner.address });

		expect(first.body.data.message).toBe(second.body.data.message);
	});

	it('should reject an empty address', async () => {
		await request(app.getHttpServer())
			.post('/api/v1.0/auth/nonce')
			.send({ address: '' })
			.expect(400);
	});
});

describe('POST /auth/login', () => {
	it('should authenticate with valid signature', async () => {
		await seedTestUser();

		const nonceRes = await request(app.getHttpServer())
			.post('/api/v1.0/auth/nonce')
			.send({ address: testSigner.address });

		const signature = await signMessage(nonceRes.body.data.message);

		const loginRes = await request(app.getHttpServer())
			.post('/api/v1.0/auth/login')
			.send({ address: testSigner.address, signature })
			.expect(200);

		const success: boolean = loginRes.body.status;
		expect(success).toBe(true);
		expect(loginRes.body.data.accessToken).toBeDefined();
		expect(loginRes.body.data.refreshToken).toBeDefined();
	});

	it('should set accessToken and refreshToken cookies', async () => {
		await seedTestUser();

		const nonceRes = await request(app.getHttpServer())
			.post('/api/v1.0/auth/nonce')
			.send({ address: testSigner.address });

		const signature = await signMessage(nonceRes.body.data.message);

		const loginRes = await request(app.getHttpServer())
			.post('/api/v1.0/auth/login')
			.send({ address: testSigner.address, signature })
			.expect(200);

		const cookies = extractCookies(loginRes);
		const cookieStr = cookies.join('; ');

		expect(cookieStr).toContain('accessToken');
		expect(cookieStr).toContain('refreshToken');
	});

	it('should reject an invalid signature', async () => {
		await seedTestUser();

		await request(app.getHttpServer())
			.post('/api/v1.0/auth/nonce')
			.send({ address: testSigner.address });

		const fakeSignature =
			'5KQzqCPnXQmH9XoYJFmUqRkXWWFGwFh1QGyERxMiCwVnHgEhvqVqRfXHqjZtYb3uSsFVkmK3pMCrCVfShxWLqKBY';

		await request(app.getHttpServer())
			.post('/api/v1.0/auth/login')
			.send({ address: testSigner.address, signature: fakeSignature })
			.expect(401);
	});

	it('should reject if user is not registered', async () => {
		const nonceRes = await request(app.getHttpServer())
			.post('/api/v1.0/auth/nonce')
			.send({ address: testSigner.address });

		const signature = await signMessage(nonceRes.body.data.message);

		await request(app.getHttpServer())
			.post('/api/v1.0/auth/login')
			.send({ address: testSigner.address, signature })
			.expect(401);
	});
});

describe('POST /auth/me', () => {
	it('should return user profile with valid dynamic token', async () => {
		await seedTestUser();

		const token = signDynamicToken();

		const meRes = await request(app.getHttpServer())
			.post('/api/v1.0/auth/me')
			.set('Cookie', [`DYNAMIC_JWT_TOKEN=${token}`])
			.expect(200);

		expect(meRes.body.status).toBe(true);
		expect(meRes.body.data.owner).toBe(testSigner.address);
		expect(meRes.body.data.name).toBe('Test');
		expect(meRes.body.data.email).toBe('test@example.com');
	});

	it('should reject without token', async () => {
		await request(app.getHttpServer()).post('/api/v1.0/auth/me').expect(401);
	});
});

describe('POST /auth/logout', () => {
	it('should clear accessToken and refreshToken cookies', async () => {
		await seedTestUser();

		const nonceRes = await request(app.getHttpServer())
			.post('/api/v1.0/auth/nonce')
			.send({ address: testSigner.address });

		const signature = await signMessage(nonceRes.body.data.message);

		const loginRes = await request(app.getHttpServer())
			.post('/api/v1.0/auth/login')
			.send({ address: testSigner.address, signature });

		const loginCookies = extractCookies(loginRes);

		const logoutRes = await request(app.getHttpServer())
			.post('/api/v1.0/auth/logout')
			.set('Cookie', loginCookies)
			.expect(200);

		const logoutCookies = extractCookies(logoutRes);
		expect(
			logoutCookies.some(
				(c: string) => c.includes('Max-Age=0') || c.includes('maxAge=0'),
			),
		).toBe(true);
	});
});

describe('POST /auth/register', () => {
	it('should create user', async () => {
		const user = {
			owner: testSigner.address,
			identity: null,
			reputation: testSigner.address,
			userProfile: testSigner.address,
			deposited: 0,
			lending: 0,
			staked: 0,
			isVerified: false,
			listings: 0,
			activeStay: null,
			name: 'Test',
			lastName: 'User',
			phone: '1234567890',
			address: 'Calle Falsa 123',
			country: 'AR',
			dateOfBirth: '1995-06-15',
			email: 'test@example.com',
		};

		const registerRes = await request(app.getHttpServer())
			.post('/api/v1.0/auth/register')
			.send(user);

		expect(registerRes.body.status).toBe(true);
		expect(registerRes.body.data).toStrictEqual({
			owner: user.owner,
			name: user.name,
			lastName: user.lastName,
			email: user.email,
			isVerified: user.isVerified,
			dateOfBirth: user.dateOfBirth,
		});
	});
});
