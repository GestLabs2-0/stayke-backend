import type { MigrationInterface, QueryRunner } from 'typeorm';

export class CoreSchema1771530336395 implements MigrationInterface {
	name = 'CoreSchema1771530336395';

	public async up(queryRunner: QueryRunner): Promise<void> {
		await queryRunner.query(
			`CREATE TABLE "users" ("id" SERIAL NOT NULL, "created_at" TIMESTAMP(6) NOT NULL DEFAULT now(), "updated_at" TIMESTAMP(6) NOT NULL DEFAULT now(), "username" character varying(60) NOT NULL, "password" character varying(100) NOT NULL, "email" character varying(150) NOT NULL, "first_name" character varying(100) NOT NULL, "last_name" character varying(100), "phone" character varying(50) NOT NULL, "active" boolean NOT NULL DEFAULT true, "last_login" TIMESTAMP, CONSTRAINT "PK_89a68e729fd451dd9a82a7b99b8" PRIMARY KEY ("id"))`,
		);
		await queryRunner.query(
			`CREATE UNIQUE INDEX "IDX_fe0bb3f6520ee0469504521e71" ON "users" ("username")`,
		);
	}

	public async down(queryRunner: QueryRunner): Promise<void> {
		await queryRunner.query(`DROP INDEX "public"."IDX_fe0bb3f6520ee0469504521e71"`);
		await queryRunner.query(`DROP TABLE "users"`);
	}
}
