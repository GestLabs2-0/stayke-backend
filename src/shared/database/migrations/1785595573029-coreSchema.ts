import { MigrationInterface, QueryRunner } from 'typeorm';

export class CoreSchema1785595573029 implements MigrationInterface {
	name = 'CoreSchema1785595573029';

	public async up(queryRunner: QueryRunner): Promise<void> {
		await queryRunner.query(
			`CREATE TABLE "stayke_users" ("owner" character varying(44) NOT NULL, "identity" character varying(44), "reputation" character varying(44) NOT NULL, "user_profile" character varying(44) NOT NULL, "deposited" integer NOT NULL, "lending" integer NOT NULL, "staked" integer NOT NULL, "is_verified" boolean NOT NULL DEFAULT false, "didit_session_status" character varying(30) NOT NULL DEFAULT 'Not Started', "listings" integer, "active_stay" character varying(44), "name" character varying(30) NOT NULL, "lastName" character varying(30) NOT NULL, "phone" character varying(30) NOT NULL, "address" character varying(500) NOT NULL, "country" character varying(2) NOT NULL, "dateOfBirth" date NOT NULL, "email" character varying(45), CONSTRAINT "UQ_2a7d9e6fa75f059118b0b4a38ae" UNIQUE ("identity"), CONSTRAINT "UQ_3cad725ec13bbc217258843b7f1" UNIQUE ("reputation"), CONSTRAINT "UQ_11f8c09c1915e3435909f943698" UNIQUE ("user_profile"), CONSTRAINT "UQ_cc8829d95c9ccc91f8541c67bfe" UNIQUE ("email"), CONSTRAINT "PK_1e351a4132a5edb299470524a99" PRIMARY KEY ("owner"))`,
		);
	}

	public async down(queryRunner: QueryRunner): Promise<void> {
		await queryRunner.query(`DROP TABLE "stayke_users"`);
	}
}
