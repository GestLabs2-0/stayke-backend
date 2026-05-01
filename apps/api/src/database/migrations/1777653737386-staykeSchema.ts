import { MigrationInterface, QueryRunner } from "typeorm";

export class StaykeSchema1777653737386 implements MigrationInterface {
  name = "StaykeSchema1777653737386";

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE "users"`);
    await queryRunner.query(`DROP TYPE "public"."users_verified_enum"`);
  }

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`CREATE TYPE "public"."users_verified_enum" AS ENUM('Verified', 'InProgress', 'VerificationFailed', 'NotVerified')`);
    await queryRunner.query(
      `CREATE TABLE "users" ("created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), "banned" boolean NOT NULL DEFAULT false, "country" character varying(2) NOT NULL, "dni" character varying NOT NULL, "documentType" "public"."users_documenttype_enum" NOT NULL, "email" character varying NOT NULL, "firstName" character varying NOT NULL, "id" SERIAL NOT NULL, "identityAddr" character varying NOT NULL, "image" character varying, "isActive" boolean NOT NULL DEFAULT false, "lastName" character varying NOT NULL, "phone" character varying NOT NULL, "privyId" character varying NOT NULL, "reputationProfileAddr" character varying NOT NULL, "userProfileAddr" character varying NOT NULL, "verified" "public"."users_verified_enum" NOT NULL DEFAULT 'NotVerified', "wallet" character varying NOT NULL, CONSTRAINT "UQ_97672ac88f789774dd47f7c8be3" UNIQUE ("email"), CONSTRAINT "UQ_45329c59e406dfb3c9e525260ad" UNIQUE ("privyId"), CONSTRAINT "UQ_9060cc503f217dcb0afe931f6eb" UNIQUE ("reputationProfileAddr"), CONSTRAINT "UQ_5561adfa4f2aa9323e98f2cb2a1" UNIQUE ("userProfileAddr"), CONSTRAINT "PK_a3ffb1c0c8416b9fc6f907b7433" PRIMARY KEY ("id"))`,
    );
  }
}
