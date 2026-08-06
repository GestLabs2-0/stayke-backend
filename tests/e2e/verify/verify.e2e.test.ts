import cookie from '@fastify/cookie';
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
import { ZodValidationPipe } from 'nestjs-zod';
import nock from 'nock';
import request from 'supertest';
import { DataSource } from 'typeorm';

import { HttpExceptionFilter } from '@/shared/filters/httpExceptionFilter.js';
import { RequestLoggerInterceptor } from '@/shared/interceptors/requestLogger.interceptor.js';
import { LoggerModule } from '@/shared/logger/logger.module.js';
import { SolanaService } from '@/shared/solana/solana.service.js';
import { AuthModule } from '@/src/authService/authModule.js';
import { HealthModule } from '@/src/health/health.module.js';
import { UsersStayke } from '@/src/usersService/entities/user.stayke.entity.js';
import { UsersModule } from '@/src/usersService/usersModule.js';
import { VerifyModule } from '@/src/verifyService/verifyModule.js';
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

let app: NestFastifyApplication;
let dataSource: DataSource;
let pgContainer: StartedPostgreSqlContainer;
let redisContainer: StartedRedisContainer;
let redisConfig: RedisConnectionConfig;
let redisClient: Redis;
let testSigner: KeyPairSigner;

const mockSolanaService = {
	createIdentity: vi.fn(),
	linkIdentity: vi.fn(),
	verifySignatureLogin: vi.fn().mockResolvedValue(true),
};

beforeAll(async () => {
	pgContainer = await startPgContainer();

	const redis = await startRedis();
	redisContainer = redis.container;
	redisConfig = redis.config;

	process.env.JWT_SECRET = 'test-jwt-secret';
	process.env.REDIS_HOST = redisConfig.host;
	process.env.REDIS_PORT = String(redisConfig.port);
	process.env.REDIS_DB = String(redisConfig.db);
	process.env.DIDIT_API_KEY = 'test-didit-api-key';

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
			UsersModule,
			AuthModule,
			VerifyModule,
		],
		providers: [
			{ provide: APP_PIPE, useClass: ZodValidationPipe },
			{ provide: APP_INTERCEPTOR, useClass: RequestLoggerInterceptor },
			{ provide: APP_FILTER, useClass: HttpExceptionFilter },
		],
	})
		.overrideProvider(SolanaService)
		.useValue(mockSolanaService)
		.compile();

	app = moduleRef.createNestApplication<NestFastifyApplication>(new FastifyAdapter());
	await app.register(cookie as never);
	app.setGlobalPrefix('api/v1.0');
	await app.init();
	await app.getHttpAdapter().getInstance().ready();

	dataSource = app.get(DataSource);

	nock.disableNetConnect();
	nock.enableNetConnect('127.0.0.1');
}, HOOK_TIMEOUT);

afterEach(async () => {
	await dataSource.query('DELETE FROM stayke_users');
	await redisClient.flushdb();
	nock.cleanAll();
	vi.clearAllMocks();
});

afterAll(async () => {
	nock.enableNetConnect();
	await app?.close();
	await redisClient?.quit();
	await stopPgContainer(pgContainer);
	await stopRedis(redisContainer);
}, HOOK_TIMEOUT);

// --- Helpers ---

async function seedTestUser(overrides: Partial<UsersStayke> = {}): Promise<UsersStayke> {
	const repo = dataSource.getRepository(UsersStayke);
	return await repo.save({
		owner: testSigner.address,
		identity: '',
		reputation: '6zL8jGvB3oPx1qRfT9yWkNcAeU5mJsVhD7rXnF2pCtQb',
		deposited: '6zL8jGvB3oPx1qRfT9yWkNcAeU5mJsVhD7rXnF2pCtQb',
		lending: null,
		staked: null,
		isVerified: false,
		listings: null,
		activeStay: null,
		name: 'Test',
		lastName: 'User',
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

async function login(): Promise<string[]> {
	const nonceRes = await request(app.getHttpServer())
		.post('/api/v1.0/auth/nonce')
		.send({ address: testSigner.address });

	const signature = await signMessage(nonceRes.body.data.message);

	const loginRes = await request(app.getHttpServer())
		.post('/api/v1.0/auth/login')
		.send({ address: testSigner.address, signature });

	return extractCookies(loginRes);
}

// --- Tests ---

describe('POST /api/v1.0/verification (webhook)', () => {
	it('debe procesar un webhook aprobado, crear identidad y retornar isVerified=true', async () => {
		await seedTestUser();

		nock('https://api.didit.me').get('/v3/session/session-abc/').reply(200, {
			session_id: 'session-abc',
			session_token: 'tok-xyz',
			url: 'https://verify.didit.me/session-abc',
			status: 'Approved',
			workflow_id: 'stayke-v1.0',
			workflow_version: 1,
			vendor_data: testSigner.address,
			metadata: {},
		});

		const identityPda = '8vHeSbTz5kLXEDTFTtNEdVixr8H7oqNJWPRkyQMCCqyS';
		mockSolanaService.createIdentity.mockResolvedValue({
			signature:
				'5JqYfTo67JFtFZoqFBpFNRHJ2LbfGTNjNaekXyjRMZxoBqu3GqwpE6pdGRx83b4m8NME3fBEAfXTTGPfn1ZPPg7B',
			identityPda,
			id: new Uint8Array([1, 2, 3]),
		});
		mockSolanaService.linkIdentity.mockResolvedValue({
			signature:
				'3nqYfTo67JFtFZoqFBpFNRHJ2LbfGTNjNaekXyjRMZxoBqu3GqwpE6pdGRx83b4m8NME3fBEAfXTTGPfn1ZPPg7C',
			identityPda,
			userProfilePda: 'BpRLT1eF2vGo5wD3hJ6kM9nPxQrStUvW7yZ8aBcD4fGh',
		});

		const res = await request(app.getHttpServer())
			.post('/api/v1.0/verification')
			.send({
				session_id: 'session-abc',
				vendor_data: testSigner.address,
				decision: {
					id_verifications: [
						{
							issuing_state: 'AR',
							document_type: 'DNI',
							document_number: '12345678',
						},
					],
				},
			})
			.expect(201);

		expect(res.body.status).toBe(true);
		expect(res.body.data).toEqual({
			isVerified: true,
			identity: identityPda,
		});
		expect(mockSolanaService.createIdentity).toHaveBeenCalledWith({
			country: 'AR',
			docType: 'DNI',
			docNumber: '12345678',
		});
		expect(mockSolanaService.linkIdentity).toHaveBeenCalledWith({
			id: new Uint8Array([1, 2, 3]),
			authority: testSigner.address,
		});
	});

	it('debe retornar isVerified=false cuando la sesión no está aprobada', async () => {
		nock('https://api.didit.me').get('/v3/session/session-pending/').reply(200, {
			session_id: 'session-pending',
			session_token: 'tok-xyz',
			url: 'https://verify.didit.me/session-pending',
			status: 'In Progress',
			workflow_id: 'stayke-v1.0',
			workflow_version: 1,
			vendor_data: testSigner.address,
			metadata: {},
		});

		const res = await request(app.getHttpServer())
			.post('/api/v1.0/verification')
			.send({
				session_id: 'session-pending',
				vendor_data: testSigner.address,
				decision: {
					id_verifications: [
						{
							issuing_state: 'AR',
							document_type: 'DNI',
							document_number: '12345678',
						},
					],
				},
			})
			.expect(201);

		expect(res.body.data).toEqual({
			isVerified: false,
			identity: null,
		});
		expect(mockSolanaService.createIdentity).not.toHaveBeenCalled();
	});

	it('debe rechazar con 400 cuando vendor_data está vacío', async () => {
		nock('https://api.didit.me').get('/v3/session/session-approved/').reply(200, {
			session_id: 'session-approved',
			session_token: 'tok-xyz',
			url: 'https://verify.didit.me/session-approved',
			status: 'Approved',
			workflow_id: 'stayke-v1.0',
			workflow_version: 1,
			vendor_data: testSigner.address,
			metadata: {},
		});

		await request(app.getHttpServer())
			.post('/api/v1.0/verification')
			.send({
				session_id: 'session-approved',
				vendor_data: '',
				decision: {
					id_verifications: [
						{
							issuing_state: 'AR',
							document_type: 'DNI',
							document_number: '12345678',
						},
					],
				},
			})
			.expect(400);
	});

	it('debe rechazar con 400 cuando el body no cumple el schema', async () => {
		await request(app.getHttpServer())
			.post('/api/v1.0/verification')
			.send({ session_id: 'abc' })
			.expect(400);
	});
});

describe('POST /api/v1.0/verification/start', () => {
	it('debe crear una sesión Didit y retornar sessionId + url', async () => {
		await seedTestUser();
		const cookies = await login();

		nock('https://api.didit.me').post('/v3/session/').reply(200, {
			session_id: 'session-new',
			session_token: 'tok-new',
			url: 'https://verify.didit.me/session-new',
			status: 'Not Started',
			workflow_id: 'stayke-v1.0',
			workflow_version: 1,
			vendor_data: testSigner.address,
			metadata: {},
		});

		const res = await request(app.getHttpServer())
			.post('/api/v1.0/verification/start')
			.set('Cookie', cookies)
			.expect(201);

		expect(res.body.status).toBe(true);
		expect(res.body.data).toEqual({
			sessionId: 'session-new',
			url: 'https://verify.didit.me/session-new',
			status: 'Not Started',
		});
	});

	it('debe rechazar con 401 sin token JWT', async () => {
		await request(app.getHttpServer()).post('/api/v1.0/verification/start').expect(401);
	});
});

describe('POST /api/v1.0/verification/progress', () => {
	it('debe retornar isVerified=true e identity para un usuario verificado', async () => {
		const identityPda = '8vHeSbTz5kLXEDTFTtNEdVixr8H7oqNJWPRkyQMCCqyS';
		await seedTestUser({ isVerified: true, identity: identityPda });
		const cookies = await login();

		const res = await request(app.getHttpServer())
			.post('/api/v1.0/verification/progress')
			.set('Cookie', cookies)
			.expect(201);

		expect(res.body.status).toBe(true);
		expect(res.body.data).toEqual({
			isVerified: true,
			identity: identityPda,
		});
	});

	it('debe retornar isVerified=false e identity=null para un usuario no verificado', async () => {
		await seedTestUser();
		const cookies = await login();

		const res = await request(app.getHttpServer())
			.post('/api/v1.0/verification/progress')
			.set('Cookie', cookies)
			.expect(201);

		expect(res.body.data).toEqual({
			isVerified: false,
			identity: null,
		});
	});

	it('debe rechazar con 401 sin token JWT', async () => {
		await request(app.getHttpServer())
			.post('/api/v1.0/verification/progress')
			.expect(401);
	});
});
