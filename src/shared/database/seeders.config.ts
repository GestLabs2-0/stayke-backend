import { config } from 'dotenv';
import { DataSource } from 'typeorm';

import { buildTypeOrmConnectionOptions } from '@/shared/database/databaseOptions.js';

config();

export default new DataSource({
	...buildTypeOrmConnectionOptions(),
	entities: ['src/**/*.entity.ts'],
	migrations: ['src/shared/database/seeders/coreSeeders.ts'],
	logging: true,
});
