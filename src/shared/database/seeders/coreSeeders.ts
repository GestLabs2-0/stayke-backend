import type { MigrationInterface, QueryRunner } from 'typeorm';

import { userDown, userSeeder } from './userSeeder.js';

export class CoreSeeder1740000000000 implements MigrationInterface {
	public async up(queryRunner: QueryRunner): Promise<void> {
		await userSeeder(queryRunner);
	}

	public async down(queryRunner: QueryRunner): Promise<void> {
		await userDown(queryRunner);
	}
}
