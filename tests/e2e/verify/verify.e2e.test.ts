import { createHmac } from 'node:crypto';

import cookie from '@fastify/cookie';
import { Global, Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { APP_FILTER, APP_INTERCEPTOR, APP_PIPE } from '@nestjs/core';
import { FastifyAdapter, NestFastifyApplication } from '@nestjs/platform-fastify';
import { Test } from '@nestjs/testing';
import { TypeOrmModule } from '@nestjs/typeorm';
import { generateKeyPairSigner, type KeyPairSigner } from '@solana/kit';
import type { StartedPostgreSqlContainer } from '@testcontainers/postgresql';
import { ZodValidationPipe } from 'nestjs-zod';
import nock from 'nock';
import request from 'supertest';
import { DataSource } from 'typeorm';

import { HttpExceptionFilter } from '@/shared/filters/httpExceptionFilter.js';
import { RequestLoggerInterceptor } from '@/shared/interceptors/requestLogger.interceptor.js';
import { LoggerModule } from '@/shared/logger/logger.module.js';
import { SolanaService } from '@/shared/solana/solana.service.js';
import { STORAGE_SERVICE } from '@/shared/storage/storage.constants.js';
import { HealthModule } from '@/src/health/health.module.js';
import { UsersStayke } from '@/src/usersService/entities/user.entity.js';
import { UsersModule } from '@/src/usersService/usersModule.js';
import { VerifyModule } from '@/src/verifyService/verifyModule.js';
import {
	getConnectionConfig,
	startPgContainer,
	stopPgContainer,
} from '../../utils/test-container.js';
import { DYNAMIC_ENV_ID, signDynamicToken } from '../utils/dynamic-auth.js';

const HOOK_TIMEOUT = 60_000;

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
const DIDIT_BASE_URL = 'https://api.didit.me';
const DIDIT_WORKFLOW_ID = 'stayke-v1.0';
const DIDIT_WEBHOOK_SECRET = 'test-didit-webhook-secret';

// Mockea jwks-rsa con el par RSA FIJO compartido (utils/dynamic-auth.js): evita el
// hoisting de createJwksRsaMock (import top-level) y la desincronización de keypairs.
vi.mock('jwks-rsa', async () => {
	const { createJwksRsaMock } = await import('../utils/dynamic-auth.js');
	return createJwksRsaMock();
});

let app: NestFastifyApplication;
let dataSource: DataSource;
let pgContainer: StartedPostgreSqlContainer;
let testSigner: KeyPairSigner;

const mockSolanaService = {
	createIdentity: vi.fn(),
	linkIdentity: vi.fn(),
};

beforeAll(async () => {
	pgContainer = await startPgContainer();

	process.env.JWT_SECRET = 'test-jwt-secret';
	process.env.DYNAMIC_ENVIRONMENT_ID = DYNAMIC_ENV_ID;
	process.env.DIDIT_API_KEY = 'test-didit-api-key';
	process.env.DIDIT_WORKFLOW_ID = DIDIT_WORKFLOW_ID;
	process.env.DIDIT_WEBHOOK_SECRET = DIDIT_WEBHOOK_SECRET;
	process.env.DIDIT_BASE_URL = DIDIT_BASE_URL;

	testSigner = await generateKeyPairSigner();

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

	app = moduleRef.createNestApplication<NestFastifyApplication>(new FastifyAdapter(), {
		rawBody: true,
	});
	await app.register(cookie as never);
	app.setGlobalPrefix('api/v1.0');
	await app.init();
	await app.getHttpAdapter().getInstance().ready();

	dataSource = app.get(DataSource);

	nock.disableNetConnect();
	nock.enableNetConnect('127.0.0.1');
}, HOOK_TIMEOUT);

afterEach(async () => {
	await dataSource.query('DELETE FROM users');
	nock.cleanAll();
	vi.clearAllMocks();
});

afterAll(async () => {
	nock.enableNetConnect();
	await app?.close();
	await stopPgContainer(pgContainer);
}, HOOK_TIMEOUT);

// --- Helpers ---

async function seedTestUser(overrides: Partial<UsersStayke> = {}): Promise<UsersStayke> {
	const repo = dataSource.getRepository(UsersStayke);
	return await repo.save({
		owner: testSigner.address,
		identity: '',
		reputation: testSigner.address,
		userProfile: testSigner.address,
		deposited: 0,
		lending: 0,
		staked: 0,
		isVerified: false,
		diditSessionStatus: 'Not Started',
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

function login(): string[] {
	return [`DYNAMIC_JWT_TOKEN=${signDynamicToken(testSigner.address)}`];
}

function sendWebhook(payload: Record<string, unknown>) {
	const signature = createHmac('sha256', DIDIT_WEBHOOK_SECRET)
		.update(JSON.stringify(payload))
		.digest('hex');

	return request(app.getHttpServer())
		.post('/api/v1.0/verification')
		.set('x-signature-v2', signature)
		.send(payload);
}

const webhookDecision = {
	id_verifications: [
		{
			issuing_state: 'AR',
			document_type: 'DNI',
			document_number: '12345678',
		},
	],
};

// --- Tests ---

describe('POST /api/v1.0/verification (webhook)', () => {
	it('debe procesar un webhook aprobado, crear identidad y actualizar el usuario', async () => {
		await seedTestUser();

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

		const res = await sendWebhook({
			session_id: 'session-abc',
			vendor_data: testSigner.address,
			status: 'Approved',
			decision: webhookDecision,
		}).expect(201);

		expect(res.body).toEqual({});
		expect(mockSolanaService.createIdentity).toHaveBeenCalledWith({
			country: 'AR',
			docType: 'DNI',
			docNumber: '12345678',
		});
		expect(mockSolanaService.linkIdentity).toHaveBeenCalledWith({
			id: new Uint8Array([1, 2, 3]),
			authority: testSigner.address,
		});

		const repo = dataSource.getRepository(UsersStayke);
		const savedUser = await repo.findOne({ where: { owner: testSigner.address } });
		expect(savedUser?.isVerified).toBe(true);
		expect(savedUser?.identity).toBe(identityPda);
		expect(savedUser?.diditSessionStatus).toBe('Approved');
	});

	it('debe guardar el estado de la sesión sin crear identidad cuando no está aprobada', async () => {
		await seedTestUser();

		const res = await sendWebhook({
			session_id: 'session-pending',
			vendor_data: testSigner.address,
			status: 'In Progress',
			decision: webhookDecision,
		}).expect(201);

		expect(res.body).toEqual({});
		expect(mockSolanaService.createIdentity).not.toHaveBeenCalled();
		expect(mockSolanaService.linkIdentity).not.toHaveBeenCalled();

		const repo = dataSource.getRepository(UsersStayke);
		const savedUser = await repo.findOne({ where: { owner: testSigner.address } });
		expect(savedUser?.isVerified).toBe(false);
		expect(savedUser?.diditSessionStatus).toBe('In Progress');
	});

	it('debe rechazar con 400 cuando vendor_data está vacío', async () => {
		await sendWebhook({
			session_id: 'session-approved',
			vendor_data: '',
			status: 'Approved',
			decision: webhookDecision,
		}).expect(400);
	});

	it('debe rechazar con 401 cuando falta la firma Didit', async () => {
		await request(app.getHttpServer())
			.post('/api/v1.0/verification')
			.send({
				session_id: 'session-abc',
				vendor_data: testSigner.address,
				status: 'Approved',
				decision: webhookDecision,
			})
			.expect(401);
	});
});

describe('POST /api/v1.0/verification/start', () => {
	it('debe crear una sesión Didit y retornar sessionId + url + status', async () => {
		await seedTestUser();
		const cookies = login();

		nock(DIDIT_BASE_URL).post('/v3/session/').reply(200, {
			session_id: 'session-new',
			session_token: 'tok-new',
			url: 'https://verify.didit.me/session-new',
			status: 'Not Started',
			workflow_id: DIDIT_WORKFLOW_ID,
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
	it('debe retornar isVerified=true, identity y diditSessionStatus para un usuario verificado', async () => {
		const identityPda = '8vHeSbTz5kLXEDTFTtNEdVixr8H7oqNJWPRkyQMCCqyS';
		await seedTestUser({
			isVerified: true,
			identity: identityPda,
			diditSessionStatus: 'Approved',
		});
		const cookies = login();

		const res = await request(app.getHttpServer())
			.post('/api/v1.0/verification/progress')
			.set('Cookie', cookies)
			.expect(201);

		expect(res.body.status).toBe(true);
		expect(res.body.data).toEqual({
			isVerified: true,
			identity: identityPda,
			diditSessionStatus: 'Approved',
		});
	});

	it('debe retornar isVerified=false, identity=null y diditSessionStatus=Not Started para un usuario no verificado', async () => {
		await seedTestUser();
		const cookies = login();

		const res = await request(app.getHttpServer())
			.post('/api/v1.0/verification/progress')
			.set('Cookie', cookies)
			.expect(201);

		expect(res.body.status).toBe(true);
		expect(res.body.data).toEqual({
			isVerified: false,
			identity: null,
			diditSessionStatus: 'Not Started',
		});
	});

	it('debe rechazar con 401 sin token JWT', async () => {
		await request(app.getHttpServer())
			.post('/api/v1.0/verification/progress')
			.expect(401);
	});
});
