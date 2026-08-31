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
import { Property } from '@/src/propertiesService/entities/property.entity.js';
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
let testSigner3: KeyPairSigner;
let testSigner4: KeyPairSigner;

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
	testSigner3 = await generateKeyPairSigner();
	testSigner4 = await generateKeyPairSigner();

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

async function seedUser(owner: string): Promise<void> {
	const repo = dataSource.getRepository(UsersStayke);
	const exists = await repo.findOne({ where: { owner } });
	if (exists) return;
	await repo.save({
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
	} as unknown as UsersStayke);
}

async function seedProperty(pda: string, hostId: string): Promise<void> {
	await seedUser(hostId);
	const repo = dataSource.getRepository(Property);
	const exists = await repo.findOne({ where: { pda } });
	if (exists) return;
	await repo.save({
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
	} as Property);
}

async function seedBooking(overrides: Partial<Booking> = {}): Promise<Booking> {
	const repo = dataSource.getRepository(Booking);
	const checkIn = overrides.checkIn ?? 1_717_200_000;
	const checkOut = overrides.checkOut ?? 1_717_800_000;
	const data = {
		idPda: testSigner1.address,
		property_pda: testSigner2.address,
		guest_profile_pda: testSigner1.address,
		host_profile_pda: testSigner2.address,
		escrow: testSigner1.address,
		totalPrice: 100_000_000,
		checkIn,
		checkOut,
		checkInDate: new Date(checkIn * 1000),
		checkOutDate: new Date(checkOut * 1000),
		status: BookingStatus.Pending,
		resellable: false,
		...overrides,
	} as Booking;

	// Las FK del booking exigen que existan guest, host y la propiedad.
	await seedUser(data.guest_profile_pda);
	await seedUser(data.host_profile_pda);
	await seedProperty(data.property_pda, data.host_profile_pda);

	return await repo.save(data);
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
			status: BookingStatus.Pending,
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
		await seedBooking({ host_profile_pda: testSigner1.address });
		await seedBooking({
			idPda: testSigner2.address,
			escrow: testSigner2.address,
			host_profile_pda: testSigner1.address,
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
			status: BookingStatus.Active,
		});

		const res = await request(app.getHttpServer())
			.get('/api/v1.0/bookings?status=Pending')
			.expect(200);

		expect(res.body.data).toHaveLength(1);
		expect(res.body.data[0].status).toBe(BookingStatus.Pending);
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
			status: BookingStatus.Pending,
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

describe('GET /api/v1.0/bookings/booked-dates', () => {
	it('debe retornar las fechas ocupadas de la propiedad excluyendo canceladas', async () => {
		const property = testSigner2.address;

		await seedBooking({
			idPda: testSigner1.address,
			escrow: testSigner1.address,
			property_pda: property,
			checkIn: 1_717_243_200, // 2024-06-01T12:00:00Z
			checkOut: 1_717_761_600, // 2024-06-07T12:00:00Z
			status: BookingStatus.Pending,
		});
		await seedBooking({
			idPda: testSigner3.address,
			escrow: testSigner3.address,
			property_pda: property,
			checkIn: 1_718_625_600, // 2024-06-17T12:00:00Z
			checkOut: 1_719_403_200, // 2024-06-26T12:00:00Z
			status: BookingStatus.Cancelled,
		});
		await seedBooking({
			idPda: testSigner4.address,
			escrow: testSigner4.address,
			property_pda: property,
			checkIn: 1_720_785_600, // 2024-07-12T12:00:00Z
			checkOut: 1_721_563_200, // 2024-07-21T12:00:00Z
			status: BookingStatus.Active,
		});
		// Otra propiedad: no debe aparecer
		await seedBooking({
			idPda: testSigner2.address,
			escrow: testSigner2.address,
			property_pda: testSigner1.address,
			status: BookingStatus.Pending,
		});

		const res = await request(app.getHttpServer())
			.get(
				'/api/v1.0/bookings/booked-dates?property=' +
					property +
					'&from=2024-05-01&to=2024-12-31',
			)
			.expect(200);

		expect(res.body.status).toBe(true);
		expect(res.body.data).toEqual([
			{ checkIn: '2024-06-01', checkOut: '2024-06-07' },
			{ checkIn: '2024-07-12', checkOut: '2024-07-21' },
		]);
	});

	it('debe usar el rango por defecto (hoy a 6 meses) cuando no se envía from/to', async () => {
		const property = testSigner1.address;
		const now = new Date();
		const nearCheckIn = Math.floor((now.getTime() + 2 * 86_400_000) / 1000);
		const nearCheckOut = nearCheckIn + 3 * 86_400;
		const farCheckIn = Math.floor((now.getTime() + 500 * 86_400_000) / 1000);
		const farCheckOut = farCheckIn + 3 * 86_400;

		await seedBooking({
			idPda: testSigner1.address,
			escrow: testSigner1.address,
			property_pda: property,
			checkIn: nearCheckIn,
			checkOut: nearCheckOut,
			status: BookingStatus.Pending,
		});
		await seedBooking({
			idPda: testSigner3.address,
			escrow: testSigner3.address,
			property_pda: property,
			checkIn: farCheckIn,
			checkOut: farCheckOut,
			status: BookingStatus.Pending,
		});

		const res = await request(app.getHttpServer())
			.get('/api/v1.0/bookings/booked-dates?property=' + property)
			.expect(200);

		expect(res.body.status).toBe(true);
		expect(res.body.data).toHaveLength(1);
		expect(res.body.data[0]).toMatchObject({ checkIn: expect.any(String) });
	});

	it('debe rechazar una property inválida con 400', async () => {
		await request(app.getHttpServer())
			.get('/api/v1.0/bookings/booked-dates?property=invalid')
			.expect(400);
	});

	it('debe rechazar un formato de fecha inválido con 400', async () => {
		await request(app.getHttpServer())
			.get(
				'/api/v1.0/bookings/booked-dates?property=' +
					testSigner1.address +
					'&from=31/05/2024',
			)
			.expect(400);
	});
});
