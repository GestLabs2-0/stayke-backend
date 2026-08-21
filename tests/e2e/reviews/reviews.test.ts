import cookie from '@fastify/cookie';
import { Global, Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { APP_FILTER, APP_INTERCEPTOR, APP_PIPE } from '@nestjs/core';
import { FastifyAdapter, NestFastifyApplication } from '@nestjs/platform-fastify';
import { Test } from '@nestjs/testing';
import { TypeOrmModule } from '@nestjs/typeorm';
import { generateKeyPairSigner, type KeyPairSigner } from '@solana/kit';
import type { StartedPostgreSqlContainer } from '@testcontainers/postgresql';
import type { StartedRedisContainer } from '@testcontainers/redis';
import { Redis } from 'ioredis';
import jwt from 'jsonwebtoken';
import { ZodValidationPipe } from 'nestjs-zod';
import request from 'supertest';
import { DataSource } from 'typeorm';

import { BookingStatus } from '@GestLabs2-0/stayke-escrow';
import { HttpExceptionFilter } from '@/shared/filters/httpExceptionFilter.js';
import { RequestLoggerInterceptor } from '@/shared/interceptors/requestLogger.interceptor.js';
import { LoggerModule } from '@/shared/logger/logger.module.js';
import { STORAGE_SERVICE } from '@/shared/storage/storage.constants.js';
import { AuthModule } from '@/src/authService/authModule.js';
import { BookingsModule } from '@/src/bookingsService/bookingsModule.js';
import { Booking } from '@/src/bookingsService/entities/bookings.entity.js';
import { HealthModule } from '@/src/health/health.module.js';
import { Property } from '@/src/propertiesService/entities/property.entity.js';
import { PropertiesModule } from '@/src/propertiesService/propertiesModule.js';
import { ReviewsModule } from '@/src/reviewService/reviewsModule.js';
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

const HOOK_TIMEOUT = 60_000;

const DYNAMIC_ENV_ID = 'test-environment-id';

// Genera un par RSA una sola vez (hoisted: disponible antes que el mock de jwks-rsa)
const { publicKeyPem, privateKeyPem } = vi.hoisted(() => {
	const { generateKeyPairSync } = process.getBuiltinModule(
		'node:crypto',
	) as typeof import('node:crypto');
	const { publicKey, privateKey } = generateKeyPairSync('rsa', {
		modulusLength: 2048,
	});
	return {
		publicKeyPem: publicKey.export({ type: 'spki', format: 'pem' }).toString(),
		privateKeyPem: privateKey.export({ type: 'pkcs8', format: 'pem' }).toString(),
	};
});

// Mockea jwks-rsa: el JwtStrategyDynamic valida la firma contra el JWKS de Dynamic;
// acá le devolvemos la clave pública usada para firmar los tokens de prueba.
vi.mock('jwks-rsa', () => ({
	JwksClient: class {
		getSigningKey() {
			return { getPublicKey: () => publicKeyPem };
		}
	},
}));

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
let redisClient: Redis;

// reviewer/host, guest (userPda), property, booking1, booking2
let signerR: KeyPairSigner;
let signerG: KeyPairSigner;
let signerP: KeyPairSigner;
let signerB1: KeyPairSigner;
let signerB2: KeyPairSigner;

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

	signerR = await generateKeyPairSigner();
	signerG = await generateKeyPairSigner();
	signerP = await generateKeyPairSigner();
	signerB1 = await generateKeyPairSigner();
	signerB2 = await generateKeyPairSigner();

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
			MockStorageModule,
			LoggerModule,
			HealthModule,
			UsersModule,
			AuthModule,
			PropertiesModule,
			BookingsModule,
			ReviewsModule,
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
	await dataSource.query('DELETE FROM reviews');
	await dataSource.query('DELETE FROM bookings');
	await dataSource.query('DELETE FROM properties');
	await dataSource.query('DELETE FROM users');
	await redisClient.flushdb();
});

afterAll(async () => {
	await app?.close();
	await redisClient?.quit();
	await stopPgContainer(pgContainer);
	await stopRedis(redisContainer);
}, HOOK_TIMEOUT);

// --- Helpers ---

async function seedUser(
	owner: string,
	overrides: Partial<UsersStayke> = {},
): Promise<UsersStayke> {
	const repo = dataSource.getRepository(UsersStayke);
	return await repo.save({
		owner,
		identity: null,
		reputation: owner,
		userProfile: owner,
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
		email: `${owner.slice(0, 20)}@example.com`,
		...overrides,
	} as UsersStayke);
}

async function seedProperty(
	pda: string,
	hostId: string,
	overrides: Partial<Property> = {},
): Promise<Property> {
	const repo = dataSource.getRepository(Property);
	return await repo.save({
		pda,
		hostId,
		title: 'Casa en la playa',
		description: 'Hermosa casa frente al mar',
		propertyType: 'casa',
		countryCode: 'AR',
		city: 'Mar del Plata',
		state: 'Buenos Aires',
		address: 'Av. Peralta Ramos 1234',
		latitude: -38.0055,
		longitude: -57.5426,
		maxGuest: 6,
		bedrooms: 3,
		bathrooms: 2,
		price: 150.0,
		minNights: 2,
		maxNights: 30,
		checkinTime: '14:00',
		checkoutTime: '10:00',
		houseRules: 'No fumar',
		hashedValue: 'a'.repeat(64),
		imageKey: 'properties/mock.jpg',
		...overrides,
	} as Property);
}

async function seedBooking(
	idPda: string,
	overrides: Partial<Booking> = {},
): Promise<Booking> {
	const repo = dataSource.getRepository(Booking);
	return await repo.save({
		idPda,
		property: signerP.address,
		guest: signerG.address,
		host: signerR.address,
		escrow: idPda,
		totalPrice: 100_000_000,
		checkIn: 1_717_200_000,
		checkOut: 1_717_800_000,
		checkInDate: new Date(1_717_200_000 * 1000),
		checkOutDate: new Date(1_717_800_000 * 1000),
		status: BookingStatus.Pending,
		resellable: false,
		guestReviewed: false,
		hostReviewed: false,
		...overrides,
	} as Booking);
}

// Firma un token "Dynamic" local para el owner indicado (el JwtStrategyDynamic lo
// valida contra el JWKS mockeado y carga al usuario por owner desde la DB).
function signDynamicToken(owner: string): string {
	return jwt.sign(
		{
			sub: owner,
			iss: `app.dynamicauth.com/${DYNAMIC_ENV_ID}`,
			scope: 'user:basic',
			verified_credentials: {
				address: owner,
				chain: 'solana',
				id: 'test-credential',
				wallet_name: 'test-wallet',
			},
		},
		privateKeyPem,
		{ algorithm: 'RS256', expiresIn: '1h' },
	);
}

async function loginAs(owner: string): Promise<string[]> {
	await seedUser(owner);
	return [`DYNAMIC_JWT_TOKEN=${signDynamicToken(owner)}`];
}

// Crea el contexto base: reviewer (autenticado) + guest + propiedad.
async function setupBase(): Promise<string[]> {
	const cookies = await loginAs(signerR.address);
	await seedUser(signerG.address);
	await seedProperty(signerP.address, signerR.address);
	return cookies;
}

async function createReview(
	cookies: string[],
	overrides: Partial<{
		bookingIdPda: string;
		userPda: string;
		propertyPda: string;
		isHostReview: boolean;
		score: number;
		comment: string;
	}> = {},
): Promise<request.Response> {
	const bookingIdPda = overrides.bookingIdPda ?? signerB1.address;
	await seedBooking(bookingIdPda);
	return await request(app.getHttpServer())
		.post('/api/v1.0/reviews')
		.set('Cookie', cookies)
		.send({
			userPda: overrides.userPda ?? signerG.address,
			bookingPda: bookingIdPda,
			propertyPda: overrides.propertyPda ?? signerP.address,
			isHostReview: overrides.isHostReview ?? false,
			score: overrides.score ?? 5,
			comment: overrides.comment ?? 'Excelente estadía',
		})
		.expect(201);
}

describe('POST /api/v1.0/reviews', () => {
	it('debe crear una review y asignar reviewerPda desde el usuario autenticado', async () => {
		const cookies = await setupBase();

		const res = await createReview(cookies, {
			bookingIdPda: signerB1.address,
			isHostReview: true,
			score: 5,
			comment: 'Gran estadía',
		});

		expect(res.body.status).toBe(true);
		expect(res.body.data).toMatchObject({
			userPda: signerG.address,
			bookingPda: signerB1.address,
			propertyPda: signerP.address,
			reviewerPda: signerR.address,
			isHostReview: true,
			score: 5,
			comment: 'Gran estadía',
		});
	});

	it('debe rechazar sin token', async () => {
		await setupBase();
		await seedBooking(signerB1.address);

		await request(app.getHttpServer())
			.post('/api/v1.0/reviews')
			.send({
				userPda: signerG.address,
				bookingPda: signerB1.address,
				propertyPda: signerP.address,
				isHostReview: false,
				score: 5,
				comment: 'Excelente',
			})
			.expect(401);
	});

	it('debe rechazar con score fuera de rango (400)', async () => {
		const cookies = await setupBase();
		await seedBooking(signerB1.address);

		await request(app.getHttpServer())
			.post('/api/v1.0/reviews')
			.set('Cookie', cookies)
			.send({
				userPda: signerG.address,
				bookingPda: signerB1.address,
				propertyPda: signerP.address,
				isHostReview: false,
				score: 10,
				comment: 'Excelente',
			})
			.expect(400);
	});

	it('debe rechazar sin campos requeridos (400)', async () => {
		const cookies = await setupBase();

		await request(app.getHttpServer())
			.post('/api/v1.0/reviews')
			.set('Cookie', cookies)
			.send({ score: 5 })
			.expect(400);
	});
});

describe('GET /api/v1.0/reviews', () => {
	it('debe retornar lista vacía cuando no hay reviews', async () => {
		const res = await request(app.getHttpServer()).get('/api/v1.0/reviews').expect(200);

		expect(res.body.status).toBe(true);
		expect(res.body.data).toEqual([]);
		expect(res.body.meta.total).toBe(0);
	});

	it('debe listar reviews con sus relaciones', async () => {
		const cookies = await setupBase();
		await createReview(cookies, { bookingIdPda: signerB1.address, score: 5 });
		await createReview(cookies, { bookingIdPda: signerB2.address, score: 3 });

		const res = await request(app.getHttpServer()).get('/api/v1.0/reviews').expect(200);

		expect(res.body.data).toHaveLength(2);
		expect(res.body.meta.total).toBe(2);
		expect(res.body.data[0]).toMatchObject({
			userPda: signerG.address,
			reviewerPda: signerR.address,
			propertyPda: signerP.address,
		});
		expect(res.body.data[0].user).toMatchObject({
			owner: signerG.address,
			name: 'Test',
			lastName: 'User',
		});
		expect(res.body.data[0].reviewer).toMatchObject({
			owner: signerR.address,
		});
		expect(res.body.data[0].property).toMatchObject({
			pda: signerP.address,
			title: 'Casa en la playa',
		});
		expect(res.body.data[0].booking).toMatchObject({
			idPda: expect.stringMatching(/^.{44}$/),
		});
	});

	it('debe filtrar por score', async () => {
		const cookies = await setupBase();
		await createReview(cookies, { bookingIdPda: signerB1.address, score: 5 });
		await createReview(cookies, { bookingIdPda: signerB2.address, score: 3 });

		const res = await request(app.getHttpServer())
			.get('/api/v1.0/reviews?score=3')
			.expect(200);

		expect(res.body.data).toHaveLength(1);
		expect(res.body.data[0].score).toBe(3);
	});

	it('debe filtrar por userPda', async () => {
		const cookies = await setupBase();
		await createReview(cookies, { bookingIdPda: signerB1.address });
		await createReview(cookies, { bookingIdPda: signerB2.address });

		const res = await request(app.getHttpServer())
			.get(`/api/v1.0/reviews?userPda=${signerG.address}`)
			.expect(200);

		expect(res.body.data).toHaveLength(2);
		expect(res.body.meta.total).toBe(2);
	});

	it('debe filtrar por bookingPda', async () => {
		const cookies = await setupBase();
		await createReview(cookies, { bookingIdPda: signerB1.address });
		await createReview(cookies, { bookingIdPda: signerB2.address });

		const res = await request(app.getHttpServer())
			.get(`/api/v1.0/reviews?bookingPda=${signerB1.address}`)
			.expect(200);

		expect(res.body.data).toHaveLength(1);
		expect(res.body.data[0].bookingPda).toBe(signerB1.address);
	});

	it('debe filtrar por propertyPda', async () => {
		const cookies = await setupBase();
		await createReview(cookies, { bookingIdPda: signerB1.address });
		await createReview(cookies, { bookingIdPda: signerB2.address });

		const res = await request(app.getHttpServer())
			.get(`/api/v1.0/reviews?propertyPda=${signerP.address}`)
			.expect(200);

		expect(res.body.data).toHaveLength(2);
		expect(res.body.meta.total).toBe(2);
	});

	it('debe filtrar por reviewerPda', async () => {
		const cookies = await setupBase();
		await createReview(cookies, { bookingIdPda: signerB1.address });
		await createReview(cookies, { bookingIdPda: signerB2.address });

		const res = await request(app.getHttpServer())
			.get(`/api/v1.0/reviews?reviewerPda=${signerR.address}`)
			.expect(200);

		expect(res.body.data).toHaveLength(2);
		expect(res.body.meta.total).toBe(2);
	});

	it('debe respetar limit y offset', async () => {
		const cookies = await setupBase();
		await createReview(cookies, { bookingIdPda: signerB1.address, score: 5 });
		await createReview(cookies, { bookingIdPda: signerB2.address, score: 3 });

		const res = await request(app.getHttpServer())
			.get('/api/v1.0/reviews?limit=1&offset=0')
			.expect(200);

		expect(res.body.data).toHaveLength(1);
		expect(res.body.meta.total).toBe(2);
	});

	it('debe retornar 400 con una address de filtro inválida', async () => {
		await request(app.getHttpServer())
			.get('/api/v1.0/reviews?userPda=invalid')
			.expect(400);
	});

	it('debe retornar 400 con un score de filtro fuera de rango', async () => {
		await request(app.getHttpServer()).get('/api/v1.0/reviews?score=9').expect(400);
	});
});
