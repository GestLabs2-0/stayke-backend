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
let testSigner1: KeyPairSigner;
let testSigner2: KeyPairSigner;

beforeAll(async () => {
	pgContainer = await startPgContainer();

	const redis = await startRedis();
	redisContainer = redis.container;
	redisConfig = redis.config;

	process.env.JWT_SECRET = 'test-jwt-secret';
	process.env.REDIS_HOST = redisConfig.host;
	process.env.REDIS_PORT = String(redisConfig.port);
	process.env.REDIS_DB = String(redisConfig.db);

	testSigner1 = await generateKeyPairSigner();
	testSigner2 = await generateKeyPairSigner();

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
			BookingsModule,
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
	await dataSource.query('DELETE FROM bookings');
	await redisClient.flushdb();
});

afterAll(async () => {
	await app?.close();
	await redisClient?.quit();
	await stopPgContainer(pgContainer);
	await stopRedis(redisContainer);
}, HOOK_TIMEOUT);

// --- Helpers ---

async function seedBooking(overrides: Partial<Booking> = {}): Promise<Booking> {
	const repo = dataSource.getRepository(Booking);
	return await repo.save({
		idPda: testSigner1.address,
		property: testSigner2.address,
		guest: testSigner1.address,
		host: testSigner2.address,
		escrow: testSigner1.address,
		totalPrice: 100_000_000,
		checkIn: 1_717_200_000,
		checkOut: 1_717_800_000,
		status: 'Pending',
		resellable: false,
		guestReviewed: false,
		hostReviewed: false,
		...overrides,
	} as Booking);
}

describe('GET /api/v1.0/bookings', () => {
	it('debe retornar lista vacía cuando no hay bookings', async () => {
		const res = await request(app.getHttpServer()).get('/api/v1.0/bookings').expect(200);

		expect(res.body.status).toBe(true);
		expect(res.body.data).toEqual([]);
		expect(res.body.meta.total).toBe(0);
	});

	it('debe listar bookings creados', async () => {
		await seedBooking();

		const res = await request(app.getHttpServer()).get('/api/v1.0/bookings').expect(200);

		expect(res.body.data).toHaveLength(1);
		expect(res.body.meta.total).toBe(1);
		expect(res.body.data[0]).toMatchObject({
			idPda: testSigner1.address,
			status: 'Pending',
		});
	});

	it('debe respetar limit y offset', async () => {
		await seedBooking({ idPda: testSigner1.address, escrow: testSigner1.address });
		await seedBooking({ idPda: testSigner2.address, escrow: testSigner2.address });

		const res = await request(app.getHttpServer())
			.get('/api/v1.0/bookings?limit=1&offset=0')
			.expect(200);

		expect(res.body.data).toHaveLength(1);
		expect(res.body.meta.total).toBe(2);
	});

	it('debe filtrar por host', async () => {
		await seedBooking({ host: testSigner1.address });
		await seedBooking({
			idPda: testSigner2.address,
			escrow: testSigner2.address,
			host: testSigner1.address,
		});

		const res = await request(app.getHttpServer())
			.get(`/api/v1.0/bookings?host=${testSigner1.address}`)
			.expect(200);

		expect(res.body.data).toHaveLength(2);
		expect(res.body.meta.total).toBe(2);
	});

	it('debe retornar 400 con address de host inválida', async () => {
		await request(app.getHttpServer()).get('/api/v1.0/bookings?host=invalid').expect(400);
	});

	it('debe filtrar por status', async () => {
		await seedBooking({ status: BookingStatus.Pending });
		await seedBooking({
			idPda: testSigner2.address,
			escrow: testSigner2.address,
			status: BookingStatus.Pending,
		});

		const res = await request(app.getHttpServer())
			.get('/api/v1.0/bookings?status=Pending')
			.expect(200);

		expect(res.body.data).toHaveLength(1);
		expect(res.body.data[0].status).toBe('Pending');
	});
});

describe('GET /api/v1.0/bookings/:idPda', () => {
	it('debe retornar un booking por idPda', async () => {
		await seedBooking();

		const res = await request(app.getHttpServer())
			.get(`/api/v1.0/bookings/${testSigner1.address}`)
			.expect(200);

		expect(res.body.status).toBe(true);
		expect(res.body.data).toMatchObject({
			idPda: testSigner1.address,
			status: 'Pending',
			totalPrice: '100000000',
		});
	});

	it('debe retornar 404 si el booking no existe', async () => {
		await request(app.getHttpServer())
			.get(`/api/v1.0/bookings/${testSigner2.address}`)
			.expect(404);
	});

	it('debe retornar 400 con idPda inválido', async () => {
		await request(app.getHttpServer()).get('/api/v1.0/bookings/invalid').expect(400);
	});
});
