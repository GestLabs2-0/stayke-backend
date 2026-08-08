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
		/* no-op */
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
	app.setGlobalPrefix('api/v1.0');
	await app.init();
	await app.getHttpAdapter().getInstance().ready();

	dataSource = app.get(DataSource);
}, HOOK_TIMEOUT);

afterEach(async () => {
	await dataSource.query('DELETE FROM properties');
	await dataSource.query('DELETE FROM stayke_users');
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
		deposited: '',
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
	await seedTestUser();

	const nonceRes = await request(app.getHttpServer())
		.post('/api/v1.0/auth/nonce')
		.send({ address: testSigner.address });

	const signature = await signMessage(nonceRes.body.data.message);

	const loginRes = await request(app.getHttpServer())
		.post('/api/v1.0/auth/login')
		.send({ address: testSigner.address, signature });

	return extractCookies(loginRes);
}

// --- Test data ---

const validProperty = {
	hostId: '9fYLFVoVqwH37C3dyPi6cpeobfbQ2jtLpN5HgAYDDdkm',
	propertyPda: '9fYLFVoVqwH37C3dyPi6cpeobfbQ2jtLpN5HgAYDDdkm',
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
		buffer: { type: 'Buffer', data: [116, 101, 115, 116] },
		filename: 'test.jpg',
		mimetype: 'image/jpeg',
	},
};

describe('POST /api/v1.0/properties', () => {
	it('debe crear una propiedad exitosamente', async () => {
		const cookies = await login();

		const res = await request(app.getHttpServer())
			.post('/api/v1.0/properties')
			.set('Cookie', cookies)
			.send(validProperty)
			.expect(201);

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
		await request(app.getHttpServer())
			.post('/api/v1.0/properties')
			.send(validProperty)
			.expect(401);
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

		await request(app.getHttpServer())
			.post('/api/v1.0/properties')
			.set('Cookie', cookies)
			.send(validProperty);

		const res = await request(app.getHttpServer())
			.get('/api/v1.0/properties')
			.expect(200);

		expect(res.body.data).toHaveLength(1);
		expect(res.body.meta.total).toBe(1);
	});

	it('debe respetar limit y offset', async () => {
		const cookies = await login();

		await request(app.getHttpServer())
			.post('/api/v1.0/properties')
			.set('Cookie', cookies)
			.send(validProperty);

		await request(app.getHttpServer())
			.post('/api/v1.0/properties')
			.set('Cookie', cookies)
			.send({
				...validProperty,
				propertyPda: 'FnHyam9w4NZoWR6mKN1CuGBritdsEWZQa4Z4oawLZGxa',
			});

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

		const createRes = await request(app.getHttpServer())
			.post('/api/v1.0/properties')
			.set('Cookie', cookies)
			.send(validProperty);

		const id = createRes.body.data.id;

		const editRes = await request(app.getHttpServer())
			.put(`/api/v1.0/properties/${id}`)
			.set('Cookie', cookies)
			.send({ title: 'Nuevo título', price: 200.0 })
			.expect(200);

		expect(editRes.body.data.title).toBe('Nuevo título');
	});

	it('debe retornar 404 si la propiedad no existe', async () => {
		const cookies = await login();

		await request(app.getHttpServer())
			.put('/api/v1.0/properties/99999')
			.set('Cookie', cookies)
			.send({ title: 'test' })
			.expect(404);
	});

	it('debe rechazar sin token', async () => {
		await request(app.getHttpServer())
			.put('/api/v1.0/properties/1')
			.send({ title: 'test' })
			.expect(401);
	});
});

describe('GET /api/v1.0/properties/filter', () => {
	it('debe retornar lista vacía sin propiedades', async () => {
		const res = await request(app.getHttpServer())
			.get('/api/v1.0/properties/filter')
			.expect(200);

		expect(res.body.status).toBe(true);
		expect(res.body.data).toEqual([]);
		expect(res.body.meta.total).toBe(0);
	});

	it('debe filtrar solo isActive: true (excluye inactivas)', async () => {
		const cookies = await login();

		await request(app.getHttpServer())
			.post('/api/v1.0/properties')
			.set('Cookie', cookies)
			.send(validProperty);

		await request(app.getHttpServer())
			.post('/api/v1.0/properties')
			.set('Cookie', cookies)
			.send({
				...validProperty,
				propertyPda: 'FnHyam9w4NZoWR6mKN1CuGBritdsEWZQa4Z4oawLZGxa',
			});

		const { Property } = await import(
			'@/src/propertiesService/entities/property.entity.js'
		);
		const repo = dataSource.getRepository(Property);
		await repo.update(
			{ propertyPda: 'FnHyam9w4NZoWR6mKN1CuGBritdsEWZQa4Z4oawLZGxa' },
			{ isActive: false },
		);

		const res = await request(app.getHttpServer())
			.get('/api/v1.0/properties/filter')
			.expect(200);

		expect(res.body.data).toHaveLength(1);
		expect(res.body.meta.total).toBe(1);
	});

	it('debe filtrar por location (city)', async () => {
		const cookies = await login();

		await request(app.getHttpServer())
			.post('/api/v1.0/properties')
			.set('Cookie', cookies)
			.send({ ...validProperty, city: 'Barcelona' });

		await request(app.getHttpServer())
			.post('/api/v1.0/properties')
			.set('Cookie', cookies)
			.send({
				...validProperty,
				propertyPda: 'FnHyam9w4NZoWR6mKN1CuGBritdsEWZQa4Z4oawLZGxa',
				city: 'Madrid',
			});

		const res = await request(app.getHttpServer())
			.get('/api/v1.0/properties/filter?location=Barc')
			.expect(200);

		expect(res.body.data).toHaveLength(1);
		expect(res.body.data[0].city).toBe('Barcelona');
	});

	it('debe filtrar por guests (maxGuest >= value)', async () => {
		const cookies = await login();

		await request(app.getHttpServer())
			.post('/api/v1.0/properties')
			.set('Cookie', cookies)
			.send({ ...validProperty, maxGuest: 2 });

		await request(app.getHttpServer())
			.post('/api/v1.0/properties')
			.set('Cookie', cookies)
			.send({
				...validProperty,
				propertyPda: 'FnHyam9w4NZoWR6mKN1CuGBritdsEWZQa4Z4oawLZGxa',
				maxGuest: 8,
			});

		const res = await request(app.getHttpServer())
			.get('/api/v1.0/properties/filter?guests=6')
			.expect(200);

		expect(res.body.data).toHaveLength(1);
		expect(res.body.data[0].maxGuest).toBe(8);
	});

	it('debe filtrar por rango de precio', async () => {
		const cookies = await login();

		await request(app.getHttpServer())
			.post('/api/v1.0/properties')
			.set('Cookie', cookies)
			.send({ ...validProperty, price: 50 });

		await request(app.getHttpServer())
			.post('/api/v1.0/properties')
			.set('Cookie', cookies)
			.send({
				...validProperty,
				propertyPda: 'FnHyam9w4NZoWR6mKN1CuGBritdsEWZQa4Z4oawLZGxa',
				price: 200,
			});

		await request(app.getHttpServer())
			.post('/api/v1.0/properties')
			.set('Cookie', cookies)
			.send({
				...validProperty,
				propertyPda: 'A1Byam9w4NZoWR6mKN1CuGBritdsEWZQa4Z4oawLZGxb',
				price: 500,
			});

		const res = await request(app.getHttpServer())
			.get('/api/v1.0/properties/filter?minPrice=100&maxPrice=300')
			.expect(200);

		expect(res.body.data).toHaveLength(1);
		expect(res.body.data[0].price).toBe('200.00');
	});

	it('debe filtrar por checkIn (>= HH:MM)', async () => {
		const cookies = await login();

		await request(app.getHttpServer())
			.post('/api/v1.0/properties')
			.set('Cookie', cookies)
			.send({ ...validProperty, checkinTime: '10:00' });

		await request(app.getHttpServer())
			.post('/api/v1.0/properties')
			.set('Cookie', cookies)
			.send({
				...validProperty,
				propertyPda: 'FnHyam9w4NZoWR6mKN1CuGBritdsEWZQa4Z4oawLZGxa',
				checkinTime: '15:00',
			});

		const res = await request(app.getHttpServer())
			.get('/api/v1.0/properties/filter?checkIn=14:00')
			.expect(200);

		expect(res.body.data).toHaveLength(1);
		expect(res.body.data[0].checkinTime).toBe('15:00:00');
	});

	it('debe filtrar por checkOut (<= HH:MM)', async () => {
		const cookies = await login();

		await request(app.getHttpServer())
			.post('/api/v1.0/properties')
			.set('Cookie', cookies)
			.send({ ...validProperty, checkoutTime: '12:00' });

		await request(app.getHttpServer())
			.post('/api/v1.0/properties')
			.set('Cookie', cookies)
			.send({
				...validProperty,
				propertyPda: 'FnHyam9w4NZoWR6mKN1CuGBritdsEWZQa4Z4oawLZGxa',
				checkoutTime: '09:00',
			});

		const res = await request(app.getHttpServer())
			.get('/api/v1.0/properties/filter?checkOut=10:00')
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
			await request(app.getHttpServer())
				.post('/api/v1.0/properties')
				.set('Cookie', cookies)
				.send({ ...validProperty, propertyPda: pdas[i], title: `Casa ${i + 1}` });
		}

		const page1 = await request(app.getHttpServer())
			.get('/api/v1.0/properties/filter?limit=2&page=1')
			.expect(200);

		expect(page1.body.data).toHaveLength(2);
		expect(page1.body.meta.total).toBe(3);
		expect(page1.body.meta.page).toBe(1);
		expect(page1.body.meta.hasPreviousPage).toBe(false);
		expect(page1.body.meta.hasNextPage).toBe(true);

		const page2 = await request(app.getHttpServer())
			.get('/api/v1.0/properties/filter?limit=2&page=2')
			.expect(200);

		expect(page2.body.data).toHaveLength(1);
		expect(page2.body.meta.page).toBe(2);
		expect(page2.body.meta.hasPreviousPage).toBe(true);
		expect(page2.body.meta.hasNextPage).toBe(false);
	});

	it('debe retornar 400 con formato de hora inválido', async () => {
		await request(app.getHttpServer())
			.get('/api/v1.0/properties/filter?checkIn=invalid')
			.expect(400);
	});
});

describe('GET /api/v1.0/properties/:id', () => {
	it('debe retornar el detalle completo con imageUrl y shape estable', async () => {
		const cookies = await login();

		const createRes = await request(app.getHttpServer())
			.post('/api/v1.0/properties')
			.set('Cookie', cookies)
			.send(validProperty);

		const id = createRes.body.data.id;

		const res = await request(app.getHttpServer())
			.get(`/api/v1.0/properties/${id}`)
			.expect(200);

		expect(res.body.status).toBe(true);
		expect(res.body.message).toBe('Property retrieved successfully');

		const { data } = res.body;

		expect(Object.keys(data).sort()).toEqual([
			'address',
			'addressHint',
			'bathrooms',
			'bedrooms',
			'checkinTime',
			'checkoutTime',
			'city',
			'countryCode',
			'created_at',
			'description',
			'hashedValue',
			'hostId',
			'houseRules',
			'id',
			'imageKey',
			'imageUrl',
			'isActive',
			'latitude',
			'longitude',
			'maxGuest',
			'maxNights',
			'minNights',
			'price',
			'propertyPda',
			'propertyType',
			'state',
			'title',
			'updated_at',
		]);

		expect(typeof data.id).toBe('number');
		expect(typeof data.title).toBe('string');
		expect(typeof data.imageUrl).toBe('string');
		expect(data.imageUrl).toContain(data.imageKey);
		expect(data.created_at).toBeDefined();
		expect(data.updated_at).toBeDefined();
	});

	it('debe retornar 404 si la propiedad no existe', async () => {
		await request(app.getHttpServer()).get('/api/v1.0/properties/99999').expect(404);
	});

	it('debe retornar 400 si el id no es numérico', async () => {
		await request(app.getHttpServer()).get('/api/v1.0/properties/abc').expect(400);
	});
});
