import { RedisContainer, StartedRedisContainer } from '@testcontainers/redis';

export interface RedisConnectionConfig {
	host: string;
	port: number;
	db: number;
	url: string;
}

function resolveRedisDb(): number {
	const workerId = process.env.VITEST_WORKER_ID;
	if (!workerId) return 0;

	const numeric = Number.parseInt(workerId, 10);
	if (Number.isNaN(numeric)) return 0;

	return numeric % 16;
}

export async function startRedis(): Promise<{
	container: StartedRedisContainer;
	config: RedisConnectionConfig;
}> {
	const container = await new RedisContainer('redis:7-alpine')
		.withStartupTimeout(30_000)
		.start();

	const db = resolveRedisDb();
	const host = container.getHost();
	const port = container.getPort();

	const url = `redis://${host}:${port}/${db}`;

	return { container, config: { host, port, db, url } };
}

export async function stopRedis(
	container: StartedRedisContainer | undefined | null,
): Promise<void> {
	if (container) {
		await container.stop();
	}
}
