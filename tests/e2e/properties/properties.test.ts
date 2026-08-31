import cookie from '@fastify/cookie';
import multipart from '@fastify/multipart';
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

import { HttpExceptionFilter } from '@/shared/filters/httpExceptionFilter.js';
import { RequestLoggerInterceptor } from '@/shared/interceptors/requestLogger.interceptor.js';
import { LoggerModule } from '@/shared/logger/logger.module.js';
import { STORAGE_SERVICE } from '@/shared/storage/storage.constants.js';
import { AuthModule } from '@/src/authService/authModule.js';
import { HealthModule } from '@/src/health/health.module.js';
import { PropertiesModule } from '@/src/propertiesService/propertiesModule.js';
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
			MockStorageModule,
			LoggerModule,
			HealthModule,
			UsersModule,
			AuthModule,
			PropertiesModule,
		],
		providers: [
			{ provide: APP_PIPE, useClass: ZodValidationPipe },
			{ provide: APP_INTERCEPTOR, useClass: RequestLoggerInterceptor },
			{ provide: APP_FILTER, useClass: HttpExceptionFilter },
		],
	}).compile();

	app = moduleRef.createNestApplication<NestFastifyApplication>(new FastifyAdapter());
	await app.register(cookie as never);
	await app.register(multipart, {
		limits: { fileSize: 5 * 1024 * 1024 },
		attachFieldsToBody: 'keyValues',
		onFile: async function (part) {
			const buffer = await part.toBuffer();
			part.value = {
				buffer,
				filename: part.filename,
				mimetype: part.mimetype,
			};
		},
	});
	app.setGlobalPrefix('api/v1.0');
	await app.init();
	await app.getHttpAdapter().getInstance().ready();

	dataSource = app.get(DataSource);
}, HOOK_TIMEOUT);

afterEach(async () => {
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

async function login(): Promise<string[]> {
	await seedTestUser();
	return [`DYNAMIC_JWT_TOKEN=${signDynamicToken()}`];
}

// Arma una petición multipart/form-data: cada campo del objeto va como field y la
// imagen (si viene) como archivo adjunto, tal como lo envía el frontend.
function multipartRequest(
	req: request.Test,
	data: Record<string, unknown>,
	image?: { buffer: Buffer; filename: string; mimetype: string },
): request.Test {
	for (const [key, value] of Object.entries(data)) {
		if (key !== 'image') req.field(key, String(value));
	}
	if (image) {
		req.attach('image', image.buffer, {
			filename: image.filename,
			contentType: image.mimetype,
		});
	}
	return req;
}

// --- Test data ---

const validProperty = {
	hostId: '9fYLFVoVqwH37C3dyPi6cpeobfbQ2jtLpN5HgAYDDdkm',
	pda: '9fYLFVoVqwH37C3dyPi6cpeobfbQ2jtLpN5HgAYDDdkm',
	title: 'Casa en la playa',
	description: 'Hermosa casa frente al mar',
	propertyType: 'casa',
	countryCode: 'AR',
	city: 'Mar del Plata',
	state: 'Buenos Aires',
	address: 'Av. Peralta Ramos 1234',
	addressHint: 'Casa azul',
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
	image: {
		buffer: Buffer.from('test'),
		filename: 'test.jpg',
		mimetype: 'image/jpeg',
	},
};

describe('POST /api/v1.0/properties', () => {
	it('debe crear una propiedad exitosamente', async () => {
		const cookies = await login();

		const res = await multipartRequest(
			request(app.getHttpServer()).post('/api/v1.0/properties').set('Cookie', cookies),
			validProperty,
			validProperty.image,
		).expect(201);

		expect(res.body.status).toBe(true);
		expect(res.body.data).toMatchObject({
			title: 'Casa en la playa',
			propertyType: 'casa',
			isActive: true,
			imageKey: 'properties/mock-uuid.jpg',
		});
		expect(res.body.data.hashedValue).toHaveLength(64);
	});

	it('debe rechazar sin token', async () => {
		await multipartRequest(
			request(app.getHttpServer()).post('/api/v1.0/properties'),
			validProperty,
			validProperty.image,
		).expect(401);
	});
});

describe('GET /api/v1.0/properties', () => {
	it('debe retornar lista vacía', async () => {
		const res = await request(app.getHttpServer())
			.get('/api/v1.0/properties')
			.expect(200);

		expect(res.body.status).toBe(true);
		expect(res.body.data).toEqual([]);
		expect(res.body.meta.total).toBe(0);
	});

	it('debe listar propiedades creadas', async () => {
		const cookies = await login();

		await multipartRequest(
			request(app.getHttpServer()).post('/api/v1.0/properties').set('Cookie', cookies),
			validProperty,
			validProperty.image,
		);

		const res = await request(app.getHttpServer())
			.get('/api/v1.0/properties')
			.expect(200);

		expect(res.body.data).toHaveLength(1);
		expect(res.body.meta.total).toBe(1);
	});

	it('debe respetar limit y offset', async () => {
		const cookies = await login();

		await multipartRequest(
			request(app.getHttpServer()).post('/api/v1.0/properties').set('Cookie', cookies),
			validProperty,
			validProperty.image,
		);

		await multipartRequest(
			request(app.getHttpServer()).post('/api/v1.0/properties').set('Cookie', cookies),
			{ ...validProperty, pda: 'FnHyam9w4NZoWR6mKN1CuGBritdsEWZQa4Z4oawLZGxa' },
			validProperty.image,
		);

		const res = await request(app.getHttpServer())
			.get('/api/v1.0/properties?limit=1&offset=0')
			.expect(200);

		expect(res.body.data).toHaveLength(1);
		expect(res.body.meta.total).toBe(2);
	});
});

describe('PUT /api/v1.0/properties/:id', () => {
	it('debe editar una propiedad exitosamente', async () => {
		const cookies = await login();

		const createRes = await multipartRequest(
			request(app.getHttpServer()).post('/api/v1.0/properties').set('Cookie', cookies),
			validProperty,
			validProperty.image,
		);

		const id = createRes.body.data.id;

		const editRes = await multipartRequest(
			request(app.getHttpServer())
				.put(`/api/v1.0/properties/${id}`)
				.set('Cookie', cookies),
			{ title: 'Nuevo título', price: 200.0 },
		).expect(200);

		expect(editRes.body.data.title).toBe('Nuevo título');
	});

	it('debe retornar 404 si la propiedad no existe', async () => {
		const cookies = await login();

		await multipartRequest(
			request(app.getHttpServer())
				.put('/api/v1.0/properties/99999')
				.set('Cookie', cookies),
			{ title: 'test' },
		).expect(404);
	});

	it('debe rechazar sin token', async () => {
		await multipartRequest(request(app.getHttpServer()).put('/api/v1.0/properties/1'), {
			title: 'test',
		}).expect(401);
	});
});

describe('GET /api/v1.0/properties', () => {
	it('debe retornar lista vacía sin propiedades', async () => {
		const res = await request(app.getHttpServer())
			.get('/api/v1.0/properties')
			.expect(200);

		expect(res.body.status).toBe(true);
		expect(res.body.data).toEqual([]);
		expect(res.body.meta.total).toBe(0);
	});

	it('debe filtrar solo isActive: true (excluye inactivas)', async () => {
		const cookies = await login();

		await multipartRequest(
			request(app.getHttpServer()).post('/api/v1.0/properties').set('Cookie', cookies),
			validProperty,
			validProperty.image,
		).expect(201);

		await multipartRequest(
			request(app.getHttpServer()).post('/api/v1.0/properties').set('Cookie', cookies),
			{
				...validProperty,
				pda: 'FnHyam9w4NZoWR6mKN1CuGBritdsEWZQa4Z4oawLZGxa',
			},
			validProperty.image,
		).expect(201);

		const { Property } = await import(
			'@/src/propertiesService/entities/property.entity.js'
		);
		const repo = dataSource.getRepository(Property);
		await repo.update(
			{ pda: 'FnHyam9w4NZoWR6mKN1CuGBritdsEWZQa4Z4oawLZGxa' },
			{ isActive: false },
		);

		const res = await request(app.getHttpServer())
			.get('/api/v1.0/properties')
			.expect(200);

		expect(res.body.data).toHaveLength(1);
		expect(res.body.meta.total).toBe(1);
	});

	it('debe filtrar por location (city)', async () => {
		const cookies = await login();

		await multipartRequest(
			request(app.getHttpServer()).post('/api/v1.0/properties').set('Cookie', cookies),
			{ ...validProperty, city: 'Barcelona' },
			validProperty.image,
		).expect(201);

		await multipartRequest(
			request(app.getHttpServer()).post('/api/v1.0/properties').set('Cookie', cookies),
			{
				...validProperty,
				pda: 'FnHyam9w4NZoWR6mKN1CuGBritdsEWZQa4Z4oawLZGxa',
				city: 'Madrid',
			},
			validProperty.image,
		).expect(201);

		const res = await request(app.getHttpServer())
			.get('/api/v1.0/properties?location=Barc')
			.expect(200);

		expect(res.body.data).toHaveLength(1);
		expect(res.body.data[0].city).toBe('Barcelona');
	});

	it('debe filtrar por guests (maxGuest >= value)', async () => {
		const cookies = await login();

		await multipartRequest(
			request(app.getHttpServer()).post('/api/v1.0/properties').set('Cookie', cookies),
			{ ...validProperty, maxGuest: 2 },
			validProperty.image,
		).expect(201);

		await multipartRequest(
			request(app.getHttpServer()).post('/api/v1.0/properties').set('Cookie', cookies),
			{
				...validProperty,
				pda: 'FnHyam9w4NZoWR6mKN1CuGBritdsEWZQa4Z4oawLZGxa',
				maxGuest: 8,
			},
			validProperty.image,
		).expect(201);

		const res = await request(app.getHttpServer())
			.get('/api/v1.0/properties?guests=6')
			.expect(200);

		expect(res.body.data).toHaveLength(1);
		expect(res.body.data[0].maxGuest).toBe(8);
	});

	it('debe filtrar por rango de precio', async () => {
		const cookies = await login();

		await multipartRequest(
			request(app.getHttpServer()).post('/api/v1.0/properties').set('Cookie', cookies),
			{ ...validProperty, price: 50 },
			validProperty.image,
		).expect(201);

		await multipartRequest(
			request(app.getHttpServer()).post('/api/v1.0/properties').set('Cookie', cookies),
			{
				...validProperty,
				pda: 'FnHyam9w4NZoWR6mKN1CuGBritdsEWZQa4Z4oawLZGxa',
				price: 200,
			},
			validProperty.image,
		).expect(201);

		await multipartRequest(
			request(app.getHttpServer()).post('/api/v1.0/properties').set('Cookie', cookies),
			{
				...validProperty,
				pda: 'A1Byam9w4NZoWR6mKN1CuGBritdsEWZQa4Z4oawLZGxb',
				price: 500,
			},
			validProperty.image,
		).expect(201);

		const res = await request(app.getHttpServer())
			.get('/api/v1.0/properties?minPrice=100&maxPrice=300')
			.expect(200);

		expect(res.body.data).toHaveLength(1);
		expect(res.body.data[0].price).toBe('200.00');
	});

	it('debe filtrar por checkIn (>= HH:MM)', async () => {
		const cookies = await login();

		await multipartRequest(
			request(app.getHttpServer()).post('/api/v1.0/properties').set('Cookie', cookies),
			{ ...validProperty, checkinTime: '10:00' },
			validProperty.image,
		).expect(201);

		await multipartRequest(
			request(app.getHttpServer()).post('/api/v1.0/properties').set('Cookie', cookies),
			{
				...validProperty,
				pda: 'FnHyam9w4NZoWR6mKN1CuGBritdsEWZQa4Z4oawLZGxa',
				checkinTime: '15:00',
			},
			validProperty.image,
		).expect(201);

		const res = await request(app.getHttpServer())
			.get('/api/v1.0/properties?checkIn=14:00')
			.expect(200);

		expect(res.body.data).toHaveLength(1);
		expect(res.body.data[0].checkinTime).toBe('15:00:00');
	});

	it('debe filtrar por checkOut (<= HH:MM)', async () => {
		const cookies = await login();

		await multipartRequest(
			request(app.getHttpServer()).post('/api/v1.0/properties').set('Cookie', cookies),
			{ ...validProperty, checkoutTime: '12:00' },
			validProperty.image,
		).expect(201);

		await multipartRequest(
			request(app.getHttpServer()).post('/api/v1.0/properties').set('Cookie', cookies),
			{
				...validProperty,
				pda: 'FnHyam9w4NZoWR6mKN1CuGBritdsEWZQa4Z4oawLZGxa',
				checkoutTime: '09:00',
			},
			validProperty.image,
		).expect(201);

		const res = await request(app.getHttpServer())
			.get('/api/v1.0/properties?checkOut=10:00')
			.expect(200);

		expect(res.body.data).toHaveLength(1);
		expect(res.body.data[0].checkoutTime).toBe('09:00:00');
	});

	it('debe paginar con page y limit', async () => {
		const cookies = await login();

		const pdas = [
			'FnHyam9w4NZoWR6mKN1CuGBritdsEWZQa4Z4oawLZGxa',
			'A1Byam9w4NZoWR6mKN1CuGBritdsEWZQa4Z4oawLZGxb',
			'B2Cyam9w4NZoWR6mKN1CuGBritdsEWZQa4Z4oawLZGxc',
		];

		for (let i = 0; i < 3; i++) {
			await multipartRequest(
				request(app.getHttpServer()).post('/api/v1.0/properties').set('Cookie', cookies),
				{ ...validProperty, pda: pdas[i], title: `Casa ${i + 1}` },
				validProperty.image,
			).expect(201);
		}

		const page1 = await request(app.getHttpServer())
			.get('/api/v1.0/properties?limit=2&page=1')
			.expect(200);

		expect(page1.body.data).toHaveLength(2);
		expect(page1.body.meta.total).toBe(3);
		expect(page1.body.meta.page).toBe(1);
		expect(page1.body.meta.hasPreviousPage).toBe(false);
		expect(page1.body.meta.hasNextPage).toBe(true);

		const page2 = await request(app.getHttpServer())
			.get('/api/v1.0/properties?limit=2&page=2')
			.expect(200);

		expect(page2.body.data).toHaveLength(1);
		expect(page2.body.meta.page).toBe(2);
		expect(page2.body.meta.hasPreviousPage).toBe(true);
		expect(page2.body.meta.hasNextPage).toBe(false);
	});

	it('debe retornar 400 con formato de hora inválido', async () => {
		await request(app.getHttpServer())
			.get('/api/v1.0/properties?checkIn=invalid')
			.expect(400);
	});
});

describe('GET /api/v1.0/properties/:idPda', () => {
	it('debe retornar la propiedad por su idPda', async () => {
		const cookies = await login();

		const createRes = await multipartRequest(
			request(app.getHttpServer()).post('/api/v1.0/properties').set('Cookie', cookies),
			validProperty,
			validProperty.image,
		);

		const pda = createRes.body.data.pda;

		const res = await request(app.getHttpServer())
			.get(`/api/v1.0/properties/${pda}`)
			.expect(200);

		expect(res.body.status).toBe(true);
		expect(res.body.data).toMatchObject({
			pda,
			title: 'Casa en la playa',
			isActive: true,
		});
		expect(res.body.data.imageUrl).toBe(
			`https://mock.s3.amazonaws.com/${createRes.body.data.imageKey}`,
		);
		expect(res.body.data.host).toMatchObject({
			owner: testSigner.address,
			name: 'Test',
			lastName: 'User',
		});
	});

	it('debe retornar 400 si idPda no es una address válida', async () => {
		await request(app.getHttpServer())
			.get('/api/v1.0/properties/not-a-valid-address')
			.expect(400);
	});

	it('debe retornar 404 si la propiedad no existe', async () => {
		await request(app.getHttpServer())
			.get('/api/v1.0/properties/9fYLFVoVqwH37C3dyPi6cpeobfbQ2jtLpN5HgAYDDdkm')
			.expect(404);
	});
});
