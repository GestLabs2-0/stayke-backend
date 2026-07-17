import type { StartedPostgreSqlContainer } from '@testcontainers/postgresql';
import { PostgreSqlContainer } from '@testcontainers/postgresql';
import { DataSource } from 'typeorm';

let container: StartedPostgreSqlContainer;
let dataSource: DataSource;

export async function startDb(): Promise<StartedPostgreSqlContainer> {
	container = await new PostgreSqlContainer()
		.withDatabase('stayke_test')
		.withUsername('test')
		.withPassword('test')
		.start();

	dataSource = new DataSource({
		type: 'postgres',
		host: container.getHost(),
		port: container.getPort(),
		username: 'test',
		password: 'test',
		database: 'stayke_test',
		entities: ['src/**/*.entity.ts'],
		migrations: ['src/shared/database/migrations/*.ts'],
		synchronize: false,
	});

	await dataSource.initialize();
	await dataSource.runMigrations();

	return container;
}

export function getDbContainer(): StartedPostgreSqlContainer {
	return container;
}

export function getDataSource(): DataSource {
	return dataSource;
}

export async function stopDb(): Promise<void> {
	await dataSource?.destroy();
	await container?.stop();
}
