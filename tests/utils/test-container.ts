import type { StartedPostgreSqlContainer } from '@testcontainers/postgresql';
import { PostgreSqlContainer } from '@testcontainers/postgresql';
import { DataSource, DataSourceOptions } from 'typeorm';

export async function startDb(): Promise<[StartedPostgreSqlContainer, DataSource]> {
	const container = await new PostgreSqlContainer('postgres:16-alpine')
		.withDatabase(`stayke_test_${process.env.VITEST_WORKER_ID ?? 'main'}`)
		.withUsername('test')
		.withPassword('test')
		.start();

	const base = getConnectionConfig(container);
	const dataSource = new DataSource(base);

	await dataSource.initialize();

	return [container, dataSource];
}

export function getConnectionConfig(
	container: StartedPostgreSqlContainer,
): DataSourceOptions {
	return {
		type: 'postgres' as const,
		host: container.getHost(),
		port: container.getPort(),
		username: container.getUsername(),
		password: container.getPassword(),
		database: container.getDatabase(),
		entities: ['src/**/*.entity.ts'],
		migrations: ['src/shared/database/migrations/*.ts'],
		synchronize: true,
	};
}

export async function stopDb(
	dataSource: DataSource,
	container: StartedPostgreSqlContainer,
): Promise<void> {
	await dataSource?.destroy();
	await container?.stop();
}
