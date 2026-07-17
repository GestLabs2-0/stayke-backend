import type { MigrationInterface, QueryRunner } from 'typeorm';

export class CoreSeeder1740000000000 implements MigrationInterface {
	public async up(_queryRunner: QueryRunner): Promise<void> {
		// Los seeders legacy de auth (users) fueron eliminados junto con el módulo auth/
	}

	public async down(_queryRunner: QueryRunner): Promise<void> {
		// No hay seeders que revertir
	}
}
