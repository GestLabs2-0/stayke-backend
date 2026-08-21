import { MigrationInterface, QueryRunner } from 'typeorm';

export class CoreSchema1787145821619 implements MigrationInterface {
	name = 'CoreSchema1787145821619';

	public async up(queryRunner: QueryRunner): Promise<void> {
		await queryRunner.query(
			`CREATE TABLE "users" ("owner" character varying(44) NOT NULL, "identity" character varying(44), "reputation" character varying(44) NOT NULL, "user_profile" character varying(44) NOT NULL, "deposited" integer NOT NULL, "lending" integer NOT NULL, "staked" integer NOT NULL, "is_verified" boolean NOT NULL DEFAULT false, "didit_session_status" character varying(30) NOT NULL DEFAULT 'Not Started', "listings" integer, "active_stay" character varying(44), "name" character varying(30) NOT NULL, "lastName" character varying(30) NOT NULL, "phone" character varying(30) NOT NULL, "address" character varying(500) NOT NULL, "country" character varying(2) NOT NULL, "dateOfBirth" date NOT NULL, "email" character varying(45), CONSTRAINT "UQ_b635d2aa252f3eb7c348ca2daf9" UNIQUE ("identity"), CONSTRAINT "UQ_9ba1a9d0b004d2cc05b2a5a012f" UNIQUE ("reputation"), CONSTRAINT "UQ_b4436feb946fe683564cec4daef" UNIQUE ("user_profile"), CONSTRAINT "UQ_97672ac88f789774dd47f7c8be3" UNIQUE ("email"), CONSTRAINT "PK_864093c7ac34e1ca6f51857ab3c" PRIMARY KEY ("owner"))`,
		);
		await queryRunner.query(
			`CREATE TABLE "properties" ("id" SERIAL NOT NULL, "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), "pda" character varying(44) NOT NULL, "host_id" character varying(44) NOT NULL, "title" character varying(255) NOT NULL, "description" text NOT NULL, "property_type" character varying(50) NOT NULL, "country_code" character(2) NOT NULL, "city" character varying(100) NOT NULL, "state" character varying(100) NOT NULL, "address" text NOT NULL, "address_hint" text, "latitude" numeric(10,7) NOT NULL, "longitude" numeric(10,7) NOT NULL, "max_guest" smallint NOT NULL, "bedrooms" smallint NOT NULL, "bathrooms" smallint NOT NULL, "price" numeric(10,2) NOT NULL, "min_nights" smallint NOT NULL, "max_nights" smallint NOT NULL, "checkin_time" TIME NOT NULL, "checkout_time" TIME NOT NULL, "house_rules" text, "hashed_value" character(64) NOT NULL, "is_active" boolean NOT NULL DEFAULT true, "image_key" text NOT NULL, "blockchain_exists" boolean NOT NULL DEFAULT false, CONSTRAINT "UQ_f6fab17b5721d2c0e543ab3903a" UNIQUE ("pda"), CONSTRAINT "PK_2d83bfa0b9fcd45dee1785af44d" PRIMARY KEY ("id"))`,
		);
		await queryRunner.query(
			`CREATE TYPE "public"."bookings_status_enum" AS ENUM('0', '1', '2', '3', '4', '5', '6', '7', '8')`,
		);
		await queryRunner.query(
			`CREATE TABLE "bookings" ("created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), "id_pda" character varying(44) NOT NULL, "property" character varying(44) NOT NULL, "guest" character varying(44) NOT NULL, "host" character varying(44) NOT NULL, "escrow" character varying(44) NOT NULL, "total_price" bigint NOT NULL, "check_in" bigint NOT NULL, "check_out" bigint NOT NULL, "status" "public"."bookings_status_enum" NOT NULL, "resellable" boolean NOT NULL DEFAULT false, "guest_reviewed" boolean NOT NULL DEFAULT false, "host_reviewed" boolean NOT NULL DEFAULT false, CONSTRAINT "UQ_0196167691fbd66290d032503d2" UNIQUE ("escrow"), CONSTRAINT "PK_2a00350edf52a3aff839de24fc4" PRIMARY KEY ("id_pda"))`,
		);
		await queryRunner.query(
			`ALTER TABLE "properties" ADD CONSTRAINT "FK_dd7a7f1c4f8e1676993489a4ed3" FOREIGN KEY ("host_id") REFERENCES "users"("owner") ON DELETE NO ACTION ON UPDATE NO ACTION`,
		);
	}

	public async down(queryRunner: QueryRunner): Promise<void> {
		await queryRunner.query(
			`ALTER TABLE "properties" DROP CONSTRAINT "FK_dd7a7f1c4f8e1676993489a4ed3"`,
		);
		await queryRunner.query(`DROP TABLE "bookings"`);
		await queryRunner.query(`DROP TYPE "public"."bookings_status_enum"`);
		await queryRunner.query(`DROP TABLE "properties"`);
		await queryRunner.query(`DROP TABLE "users"`);
	}
}
