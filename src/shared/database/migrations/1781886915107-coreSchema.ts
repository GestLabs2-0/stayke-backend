import { MigrationInterface, QueryRunner } from 'typeorm';

export class CoreSchema1781886915107 implements MigrationInterface {
	name = 'CoreSchema1781886915107';

	public async up(queryRunner: QueryRunner): Promise<void> {
		await queryRunner.query(
			`CREATE TABLE "stayke_users" ("id" SERIAL NOT NULL, "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), "owner" character varying(44) NOT NULL, "user_profile" character varying(44) NOT NULL, "identity" character varying(44) NOT NULL, "reputation" character varying(44) NOT NULL, "deposited" character varying(78) NOT NULL DEFAULT '0', "lending" character varying(78), "staked" character varying(78), "is_verified" boolean NOT NULL DEFAULT false, "listings" integer, "active_stay" character varying(44), "name" character varying(30) NOT NULL, "lastName" character varying(30) NOT NULL, "dateOfBirth" date NOT NULL, "email" character varying NOT NULL, CONSTRAINT "UQ_1e351a4132a5edb299470524a99" UNIQUE ("owner"), CONSTRAINT "UQ_11f8c09c1915e3435909f943698" UNIQUE ("user_profile"), CONSTRAINT "UQ_2a7d9e6fa75f059118b0b4a38ae" UNIQUE ("identity"), CONSTRAINT "UQ_3cad725ec13bbc217258843b7f1" UNIQUE ("reputation"), CONSTRAINT "CHK_ded0cb6d0640ab9fdb03b3da12" CHECK (CHAR_LENGTH(active_stay) >= 32), CONSTRAINT "CHK_a592f9447cd4ed53284d02b5f6" CHECK (CHAR_LENGTH(reputation) >= 32), CONSTRAINT "CHK_52ebd72fcdc48767af403016eb" CHECK (CHAR_LENGTH(identity) >= 32), CONSTRAINT "CHK_90dcd5ad6da3a0bba7ad2ef146" CHECK (CHAR_LENGTH(user_profile) >= 32), CONSTRAINT "CHK_d20efb438245a2b258e1279f71" CHECK (CHAR_LENGTH(owner) >= 32), CONSTRAINT "PK_75a4771547a399e9a41c94f2dcb" PRIMARY KEY ("id"))`,
		);
		await queryRunner.query(
			`CREATE TABLE "users" ("id" SERIAL NOT NULL, "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), "username" character varying(60) NOT NULL, "password" character varying(100) NOT NULL, "email" character varying(150) NOT NULL, "first_name" character varying(100) NOT NULL, "last_name" character varying(100), "phone" character varying(50) NOT NULL, "active" boolean NOT NULL DEFAULT true, "last_login" TIMESTAMP, CONSTRAINT "UQ_fe0bb3f6520ee0469504521e710" UNIQUE ("username"), CONSTRAINT "PK_a3ffb1c0c8416b9fc6f907b7433" PRIMARY KEY ("id"))`,
		);
	}

	public async down(queryRunner: QueryRunner): Promise<void> {
		await queryRunner.query(`DROP TABLE "users"`);
		await queryRunner.query(`DROP TABLE "stayke_users"`);
	}
}
