import { MigrationInterface, QueryRunner } from "typeorm";

export class StaykeSchema1777137271163 implements MigrationInterface {
  name = "StaykeSchema1777137271163";

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE "users"`);
  }

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE "users" ("updated_at" TIMESTAMP NOT NULL DEFAULT now(), "created_at" TIMESTAMP NOT NULL DEFAULT now(), "id" SERIAL NOT NULL, "wallet" character varying NOT NULL, "firstName" character varying NOT NULL, "lastName" character varying NOT NULL, "email" character varying NOT NULL, "country" character varying(2) NOT NULL, "dni" character varying NOT NULL, "userProfileAddr" character varying NOT NULL, "reputationProfileAddr" character varying NOT NULL, "identityAddr" character varying NOT NULL, "documentType" character varying NOT NULL, "verified" boolean NOT NULL DEFAULT false, "banned" boolean NOT NULL DEFAULT false, "isActive" boolean NOT NULL DEFAULT false, "phone" character varying NOT NULL, CONSTRAINT "UQ_97672ac88f789774dd47f7c8be3" UNIQUE ("email"), CONSTRAINT "UQ_5561adfa4f2aa9323e98f2cb2a1" UNIQUE ("userProfileAddr"), CONSTRAINT "UQ_9060cc503f217dcb0afe931f6eb" UNIQUE ("reputationProfileAddr"), CONSTRAINT "PK_a3ffb1c0c8416b9fc6f907b7433" PRIMARY KEY ("id"))`,
    );
  }
}
