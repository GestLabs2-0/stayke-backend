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

import { HttpExceptionFilter } from '@/shared/filters/httpExceptionFilter.js';
import { RequestLoggerInterceptor } from '@/shared/interceptors/requestLogger.interceptor.js';
import { LoggerModule } from '@/shared/logger/logger.module.js';
import { STORAGE_SERVICE } from '@/shared/storage/storage.constants.js';
import { AuthModule } from '@/src/authService/authModule.js';
import { BookingsModule } from '@/src/bookingsService/bookingsModule.js';
import { Booking } from '@/src/bookingsService/entities/bookings.entity.js';
import { HealthModule } from '@/src/health/health.module.js';
import { Review } from '@/src/reviewsService/entities/review.entity.js';
import { ReviewsModule } from '@/src/reviewsService/reviewsModule.js';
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
let redisClient: Redis;
let guestAddress: string;
let hostAddress: string;
let otherAddress: string;
let bookingAddress: string;

beforeAll(async () => {
	pgContainer = await startPgContainer();

	const redis = await startRedis();
	redisContainer = redis.container;
	redisConfig = redis.config;

	process.env.JWT_SECRET = 'test-jwt-secret';
	process.env.REDIS_HOST = redisConfig.host;
	process.env.REDIS_PORT = String(redisConfig.port);
	process.env.REDIS_DB = String(redisConfig.db);

	const s1 = await generateKeyPairSigner();
	const s2 = await generateKeyPairSigner();
	const s3 = await generateKeyPairSigner();
	const s4 = await generateKeyPairSigner();

	guestAddress = s1.address;
	hostAddress = s2.address;
	otherAddress = s3.address;
	bookingAddress = s4.address;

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
	const entity = repo.create({
		idPda: bookingAddress,
		property: otherAddress,
		guest: guestAddress,
		host: hostAddress,
		escrow: bookingAddress,
		totalPrice: 100_000_000,
		checkIn: 1_717_200_000,
		checkOut: 1_717_800_000,
		status: 'Active',
		resellable: false,
		guestReviewed: false,
		hostReviewed: false,
		...overrides,
	} as Booking);
	return await repo.save(entity);
}

async function seedReview(overrides: Partial<Review> = {}): Promise<Review> {
	await seedBooking();
	const repo = dataSource.getRepository(Review);
	const entity = repo.create({
		bookingPubkey: bookingAddress,
		authorPubkey: guestAddress,
		score: 5,
		comment: 'Excelente estadía',
		role: 'guest',
		hashedValue: 'a'.repeat(64),
		...overrides,
	} as Review);
	return await repo.save(entity);
}

describe('POST /api/v1.0/reviews', () => {
	it('debe crear una review exitosamente', async () => {
		await seedBooking();

		const res = await request(app.getHttpServer())
			.post('/api/v1.0/reviews')
			.send({
				bookingPubkey: bookingAddress,
				authorPubkey: guestAddress,
				score: 5,
				comment: 'Excelente estadía',
			})
			.expect(201);

		expect(res.body.status).toBe(true);
		expect(res.body.data).toMatchObject({
			bookingPubkey: bookingAddress,
			authorPubkey: guestAddress,
			score: 5,
			comment: 'Excelente estadía',
			role: 'guest',
		});
		expect(res.body.data.hashedValue).toHaveLength(64);
	});

	it('debe asignar rol host cuando el autor es el host', async () => {
		await seedBooking();

		const res = await request(app.getHttpServer())
			.post('/api/v1.0/reviews')
			.send({
				bookingPubkey: bookingAddress,
				authorPubkey: hostAddress,
				score: 4,
				comment: 'Buen huésped',
			})
			.expect(201);

		expect(res.body.data.role).toBe('host');
	});

	it('debe retornar 404 si el booking no existe', async () => {
		const res = await request(app.getHttpServer())
			.post('/api/v1.0/reviews')
			.send({
				bookingPubkey: otherAddress,
				authorPubkey: guestAddress,
				score: 5,
				comment: 'Test',
			})
			.expect(404);

		expect(res.body.message).toContain('not found');
	});

	it('debe retornar 400 si el autor no es host ni guest', async () => {
		await seedBooking();

		const res = await request(app.getHttpServer())
			.post('/api/v1.0/reviews')
			.send({
				bookingPubkey: bookingAddress,
				authorPubkey: otherAddress,
				score: 5,
				comment: 'Test',
			})
			.expect(400);

		expect(res.body.message).toContain('not the host or guest');
	});

	it('debe retornar 409 si ya existe una review del mismo autor para el mismo booking', async () => {
		await seedReview();

		const res = await request(app.getHttpServer())
			.post('/api/v1.0/reviews')
			.send({
				bookingPubkey: bookingAddress,
				authorPubkey: guestAddress,
				score: 3,
				comment: 'Segunda review',
			})
			.expect(409);

		expect(res.body.message).toContain('already exists');
	});

	it('debe retornar 400 si el score está fuera de rango', async () => {
		await seedBooking();

		await request(app.getHttpServer())
			.post('/api/v1.0/reviews')
			.send({
				bookingPubkey: bookingAddress,
				authorPubkey: guestAddress,
				score: 6,
				comment: 'Test',
			})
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

	it('debe listar reviews creadas', async () => {
		await seedReview();

		const res = await request(app.getHttpServer()).get('/api/v1.0/reviews').expect(200);

		expect(res.body.data).toHaveLength(1);
		expect(res.body.meta.total).toBe(1);
		expect(res.body.data[0]).toMatchObject({
			role: 'guest',
			score: 5,
		});
	});

	it('debe respetar limit y offset', async () => {
		await seedReview();
		await seedBooking({ idPda: otherAddress, escrow: otherAddress } as Booking);
		const repo = dataSource.getRepository(Review);
		await repo.save(
			repo.create({
				bookingPubkey: otherAddress,
				authorPubkey: hostAddress,
				score: 4,
				comment: 'Buena estadía',
				role: 'host',
				hashedValue: 'b'.repeat(64),
			} as Review),
		);

		const res = await request(app.getHttpServer())
			.get('/api/v1.0/reviews?limit=1&offset=0')
			.expect(200);

		expect(res.body.data).toHaveLength(1);
		expect(res.body.meta.total).toBe(2);
	});

	it('debe filtrar por bookingPubkey', async () => {
		await seedReview();

		const res = await request(app.getHttpServer())
			.get(`/api/v1.0/reviews?bookingPubkey=${bookingAddress}`)
			.expect(200);

		expect(res.body.data).toHaveLength(1);
	});

	it('debe filtrar por authorPubkey', async () => {
		await seedReview();

		const res = await request(app.getHttpServer())
			.get(`/api/v1.0/reviews?authorPubkey=${guestAddress}`)
			.expect(200);

		expect(res.body.data).toHaveLength(1);
	});

	it('debe filtrar por role', async () => {
		await seedReview();

		const res = await request(app.getHttpServer())
			.get('/api/v1.0/reviews?role=guest')
			.expect(200);

		expect(res.body.data).toHaveLength(1);
	});

	it('debe retornar vacío si el filtro de role no coincide', async () => {
		await seedReview();

		const res = await request(app.getHttpServer())
			.get('/api/v1.0/reviews?role=host')
			.expect(200);

		expect(res.body.data).toHaveLength(0);
	});
});

describe('GET /api/v1.0/reviews/:id', () => {
	it('debe retornar una review por ID', async () => {
		const review = await seedReview();

		const res = await request(app.getHttpServer())
			.get(`/api/v1.0/reviews/${review.id}`)
			.expect(200);

		expect(res.body.status).toBe(true);
		expect(res.body.data).toMatchObject({
			id: review.id,
			role: 'guest',
			score: 5,
		});
	});

	it('debe retornar 404 si la review no existe', async () => {
		await request(app.getHttpServer()).get('/api/v1.0/reviews/99999').expect(404);
	});
});
