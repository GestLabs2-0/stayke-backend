import type { StartedPostgreSqlContainer } from '@testcontainers/postgresql';
import { PostgreSqlContainer } from '@testcontainers/postgresql';
import { DataSource, type DataSourceOptions } from 'typeorm';

export async function startDb(): Promise<[StartedPostgreSqlContainer, DataSource]> {
	const container = await startPgContainer();
	const dataSource = new DataSource(buildDataSourceOptions(container));
	await dataSource.initialize();
	return [container, dataSource];
}

export function startPgContainer(): Promise<StartedPostgreSqlContainer> {
	return new PostgreSqlContainer('postgres:16-alpine')
		.withDatabase(`stayke_test_${process.env.VITEST_WORKER_ID ?? 'main'}`)
		.withUsername('test')
		.withPassword('test')
		.start();
}

export function getConnectionConfig(
	container: StartedPostgreSqlContainer,
): DataSourceOptions {
	return buildDataSourceOptions(container);
}

function buildDataSourceOptions(
	container: StartedPostgreSqlContainer,
): DataSourceOptions {
	return {
		type: 'postgres' as const,
		host: container.getHost(),
		port: container.getPort(),
		username: container.getUsername(),
		password: container.getPassword(),
		database: container.getDatabase(),
		synchronize: true,
	};
}

export async function stopDb(
	dataSource: DataSource | undefined | null,
	container: StartedPostgreSqlContainer | undefined | null,
): Promise<void> {
	if (dataSource) await dataSource.destroy();
	if (container) await container.stop();
}

export async function stopPgContainer(
	container: StartedPostgreSqlContainer | undefined | null,
): Promise<void> {
	if (container) await container.stop();
}
