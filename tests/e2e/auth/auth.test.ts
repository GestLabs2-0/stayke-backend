import cookie from "@fastify/cookie";
import { ConfigModule } from "@nestjs/config";
import { APP_FILTER, APP_INTERCEPTOR, APP_PIPE } from "@nestjs/core";
import {
  FastifyAdapter,
  NestFastifyApplication,
} from "@nestjs/platform-fastify";
import { Test } from "@nestjs/testing";
import { TypeOrmModule } from "@nestjs/typeorm";
import {
  createSignableMessage,
  generateKeyPairSigner,
  getBase58Decoder,
  type KeyPairSigner,
} from "@solana/kit";
import type { StartedPostgreSqlContainer } from "@testcontainers/postgresql";
import type { StartedRedisContainer } from "@testcontainers/redis";
import { Redis } from "ioredis";
import { ZodValidationPipe } from "nestjs-zod";
import request from "supertest";
import { DataSource } from "typeorm";

import { HttpExceptionFilter } from "@/shared/filters/httpExceptionFilter.js";
import { RequestLoggerInterceptor } from "@/shared/interceptors/requestLogger.interceptor.js";
import { LoggerModule } from "@/shared/logger/logger.module.js";
import { AuthModule } from "@/src/authService/authModule.js";
import { HealthModule } from "@/src/health/health.module.js";
import { UsersStayke } from "@/src/usersService/entities/user.stayke.entity.js";
import { UsersModule } from "@/src/usersService/usersModule.js";
import {
  getConnectionConfig,
  startPgContainer,
  stopPgContainer,
} from "../../utils/test-container.js";
import {
  type RedisConnectionConfig,
  startRedis,
  stopRedis,
} from "../../utils/test-container.redis.js";

const HOOK_TIMEOUT = 60_000;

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

  process.env.JWT_SECRET = "test-jwt-secret";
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
      UsersModule,
      AuthModule,
    ],
    providers: [
      { provide: APP_PIPE, useClass: ZodValidationPipe },
      { provide: APP_INTERCEPTOR, useClass: RequestLoggerInterceptor },
      { provide: APP_FILTER, useClass: HttpExceptionFilter },
    ],
  }).compile();

  app = moduleRef.createNestApplication<NestFastifyApplication>(
    new FastifyAdapter(),
  );
  await app.register(cookie as never);
  app.setGlobalPrefix("api/v1.0");
  await app.init();
  await app.getHttpAdapter().getInstance().ready();

  dataSource = app.get(DataSource);
}, HOOK_TIMEOUT);

afterEach(async () => {
  await dataSource.query("DELETE FROM stayke_users");
  await redisClient.flushdb();
});

afterAll(async () => {
  await app?.close();
  await redisClient?.quit();
  await stopPgContainer(pgContainer);
  await stopRedis(redisContainer);
}, HOOK_TIMEOUT);

async function seedTestUser(
  overrides: Partial<UsersStayke> = {},
): Promise<UsersStayke> {
  const repo = dataSource.getRepository(UsersStayke);
  return await repo.save({
    owner: testSigner.address,
    identity: "",
    reputation: "",
    deposited: "",
    lending: null,
    staked: null,
    isVerified: false,
    listings: null,
    activeStay: null,
    name: "Test",
    lastName: "User",
    dateOfBirth: "1995-06-15",
    email: "test@example.com",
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
  const raw = res.headers["set-cookie"];
  if (!raw) return [];
  return Array.isArray(raw) ? raw : [raw];
}

describe("POST /auth/nonce", () => {
  it("should return a nonce for a valid Solana address", async () => {
    const res = await request(app.getHttpServer())
      .post("/api/v1.0/auth/nonce")
      .send({ address: testSigner.address })
      .expect(200);

    expect(res.body.status).toBe(true);
    expect(res.body.data.message).toMatch(/^Stayke Auth - Nonce: \d+$/);
    expect(res.body.data.expiresAt).toBeDefined();
  });

  it("should return the same nonce on subsequent requests", async () => {
    const first = await request(app.getHttpServer())
      .post("/api/v1.0/auth/nonce")
      .send({ address: testSigner.address });

    const second = await request(app.getHttpServer())
      .post("/api/v1.0/auth/nonce")
      .send({ address: testSigner.address });

    expect(first.body.data.message).toBe(second.body.data.message);
  });

  it("should reject an empty address", async () => {
    await request(app.getHttpServer())
      .post("/api/v1.0/auth/nonce")
      .send({ address: "" })
      .expect(400);
  });
});

describe("POST /auth/login", () => {
  it("should authenticate with valid signature", async () => {
    await seedTestUser();

    const nonceRes = await request(app.getHttpServer())
      .post("/api/v1.0/auth/nonce")
      .send({ address: testSigner.address });

    const signature = await signMessage(nonceRes.body.data.message);

    const loginRes = await request(app.getHttpServer())
      .post("/api/v1.0/auth/login")
      .send({ address: testSigner.address, signature })
      .expect(200);

    const success: boolean = loginRes.body.status;
    expect(success).toBe(true);
    expect(loginRes.body.data.accessToken).toBeDefined();
    expect(loginRes.body.data.refreshToken).toBeDefined();
  });

  it("should set accessToken and refreshToken cookies", async () => {
    await seedTestUser();

    const nonceRes = await request(app.getHttpServer())
      .post("/api/v1.0/auth/nonce")
      .send({ address: testSigner.address });

    const signature = await signMessage(nonceRes.body.data.message);

    const loginRes = await request(app.getHttpServer())
      .post("/api/v1.0/auth/login")
      .send({ address: testSigner.address, signature })
      .expect(200);

    const cookies = extractCookies(loginRes);
    const cookieStr = cookies.join("; ");

    expect(cookieStr).toContain("accessToken");
    expect(cookieStr).toContain("refreshToken");
  });

  it("should reject an invalid signature", async () => {
    await seedTestUser();

    await request(app.getHttpServer())
      .post("/api/v1.0/auth/nonce")
      .send({ address: testSigner.address });

    const fakeSignature =
      "5KQzqCPnXQmH9XoYJFmUqRkXWWFGwFh1QGyERxMiCwVnHgEhvqVqRfXHqjZtYb3uSsFVkmK3pMCrCVfShxWLqKBY";

    await request(app.getHttpServer())
      .post("/api/v1.0/auth/login")
      .send({ address: testSigner.address, signature: fakeSignature })
      .expect(401);
  });

  it("should reject if user is not registered", async () => {
    const nonceRes = await request(app.getHttpServer())
      .post("/api/v1.0/auth/nonce")
      .send({ address: testSigner.address });

    const signature = await signMessage(nonceRes.body.data.message);

    await request(app.getHttpServer())
      .post("/api/v1.0/auth/login")
      .send({ address: testSigner.address, signature })
      .expect(401);
  });
});

describe("GET /auth/me", () => {
  it("should return user profile with valid token", async () => {
    await seedTestUser();

    const nonceRes = await request(app.getHttpServer())
      .post("/api/v1.0/auth/nonce")
      .send({ address: testSigner.address });

    const signature = await signMessage(nonceRes.body.data.message);

    const loginRes = await request(app.getHttpServer())
      .post("/api/v1.0/auth/login")
      .send({ address: testSigner.address, signature });

    const cookies = extractCookies(loginRes);

    const meRes = await request(app.getHttpServer())
      .get("/api/v1.0/auth/me")
      .set("Cookie", cookies)
      .expect(200);

    expect(meRes.body.status).toBe(true);
    expect(meRes.body.data.owner).toBe(testSigner.address);
    expect(meRes.body.data.name).toBe("Test");
    expect(meRes.body.data.email).toBe("test@example.com");
  });

  it("should reject without token", async () => {
    await request(app.getHttpServer()).get("/api/v1.0/auth/me").expect(401);
  });
});

describe("POST /auth/logout", () => {
  it("should clear accessToken and refreshToken cookies", async () => {
    await seedTestUser();

    const nonceRes = await request(app.getHttpServer())
      .post("/api/v1.0/auth/nonce")
      .send({ address: testSigner.address });

    const signature = await signMessage(nonceRes.body.data.message);

    const loginRes = await request(app.getHttpServer())
      .post("/api/v1.0/auth/login")
      .send({ address: testSigner.address, signature });

    const loginCookies = extractCookies(loginRes);

    const logoutRes = await request(app.getHttpServer())
      .post("/api/v1.0/auth/logout")
      .set("Cookie", loginCookies)
      .expect(200);

    const logoutCookies = extractCookies(logoutRes);
    expect(
      logoutCookies.some(
        (c: string) => c.includes("Max-Age=0") || c.includes("maxAge=0"),
      ),
    ).toBe(true);
  });
});
