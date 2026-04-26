import { MigrationInterface, QueryRunner } from "typeorm";

export class StaykeSchema1777190037123 implements MigrationInterface {
  name = "StaykeSchema1777190037123";

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE "users"`);
    await queryRunner.query(`DROP TYPE "public"."users_documenttype_enum"`);
  }

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`CREATE TYPE "public"."users_documenttype_enum" AS ENUM('Passport', 'DriversLicense', 'IdCard')`);
    await queryRunner.query(
      `CREATE TABLE "users" ("created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), "banned" boolean NOT NULL DEFAULT false, "country" character varying(2) NOT NULL, "dni" character varying NOT NULL, "documentType" "public"."users_documenttype_enum" NOT NULL, "email" character varying NOT NULL, "firstName" character varying NOT NULL, "id" SERIAL NOT NULL, "identityAddr" character varying NOT NULL, "isActive" boolean NOT NULL DEFAULT false, "lastName" character varying NOT NULL, "phone" character varying NOT NULL, "reputationProfileAddr" character varying NOT NULL, "userProfileAddr" character varying NOT NULL, "verified" boolean NOT NULL DEFAULT false, "wallet" character varying NOT NULL, "image" character varying, CONSTRAINT "UQ_97672ac88f789774dd47f7c8be3" UNIQUE ("email"), CONSTRAINT "UQ_9060cc503f217dcb0afe931f6eb" UNIQUE ("reputationProfileAddr"), CONSTRAINT "UQ_5561adfa4f2aa9323e98f2cb2a1" UNIQUE ("userProfileAddr"), CONSTRAINT "PK_a3ffb1c0c8416b9fc6f907b7433" PRIMARY KEY ("id"))`,
    );
  }
}
