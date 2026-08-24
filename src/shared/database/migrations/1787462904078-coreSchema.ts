import { MigrationInterface, QueryRunner } from 'typeorm';

export class CoreSchema1787462904078 implements MigrationInterface {
	name = 'CoreSchema1787462904078';

	public async up(queryRunner: QueryRunner): Promise<void> {
		await queryRunner.query(
			`CREATE TYPE "public"."admins_rol_enum" AS ENUM('SUPER_ADMIN', 'ADMIN')`,
		);
		await queryRunner.query(
			`CREATE TABLE "admins" ("id" SERIAL NOT NULL, "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), "email" character varying(255) NOT NULL, "password" character varying(255) NOT NULL, "rol" "public"."admins_rol_enum" NOT NULL DEFAULT 'ADMIN', CONSTRAINT "UQ_051db7d37d478a69a7432df1479" UNIQUE ("email"), CONSTRAINT "PK_e3b38270c97a854c48d2e80874e" PRIMARY KEY ("id"))`,
		);
		await queryRunner.query(
			`CREATE TABLE "users" ("owner" character varying(44) NOT NULL, "identity" character varying(44), "reputation" character varying(44) NOT NULL, "user_profile" character varying(44) NOT NULL, "deposited" integer NOT NULL, "lending" integer NOT NULL, "staked" integer NOT NULL, "is_verified" boolean NOT NULL DEFAULT false, "didit_session_status" character varying(30) NOT NULL DEFAULT 'Not Started', "listings" integer, "active_stay" character varying(44), "name" character varying(30) NOT NULL, "lastName" character varying(30) NOT NULL, "phone" character varying(30) NOT NULL, "address" character varying(500) NOT NULL, "country" character varying(2) NOT NULL, "dateOfBirth" date NOT NULL, "email" character varying(45), "avatar_url" character varying(500), CONSTRAINT "UQ_b635d2aa252f3eb7c348ca2daf9" UNIQUE ("identity"), CONSTRAINT "UQ_9ba1a9d0b004d2cc05b2a5a012f" UNIQUE ("reputation"), CONSTRAINT "UQ_b4436feb946fe683564cec4daef" UNIQUE ("user_profile"), CONSTRAINT "UQ_97672ac88f789774dd47f7c8be3" UNIQUE ("email"), CONSTRAINT "PK_864093c7ac34e1ca6f51857ab3c" PRIMARY KEY ("owner"))`,
		);
		await queryRunner.query(
			`CREATE TABLE "properties" ("id" SERIAL NOT NULL, "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), "pda" character varying(44) NOT NULL, "host_id" character varying(44) NOT NULL, "title" character varying(255) NOT NULL, "description" text NOT NULL, "property_type" character varying(50) NOT NULL, "country_code" character(2) NOT NULL, "city" character varying(100) NOT NULL, "state" character varying(100) NOT NULL, "address" text NOT NULL, "address_hint" text, "latitude" numeric(10,7) NOT NULL, "longitude" numeric(10,7) NOT NULL, "max_guest" smallint NOT NULL, "bedrooms" smallint NOT NULL, "bathrooms" smallint NOT NULL, "price" numeric(10,2) NOT NULL, "min_nights" smallint NOT NULL, "max_nights" smallint NOT NULL, "checkin_time" TIME NOT NULL, "checkout_time" TIME NOT NULL, "house_rules" text, "hashed_value" character(64) NOT NULL, "is_active" boolean NOT NULL DEFAULT true, "image_key" text NOT NULL, "blockchain_exists" boolean NOT NULL DEFAULT false, CONSTRAINT "UQ_f6fab17b5721d2c0e543ab3903a" UNIQUE ("pda"), CONSTRAINT "PK_2d83bfa0b9fcd45dee1785af44d" PRIMARY KEY ("id"))`,
		);
		await queryRunner.query(
			`CREATE TABLE "conversations" ("id" SERIAL NOT NULL, "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), "guest_id" character varying(44) NOT NULL, "host_id" character varying(44) NOT NULL, "property_id" integer, CONSTRAINT "UQ_conversation_guest_host" UNIQUE ("guest_id", "host_id"), CONSTRAINT "PK_ee34f4f7ced4ec8681f26bf04ef" PRIMARY KEY ("id"))`,
		);
		await queryRunner.query(
			`CREATE TABLE "messages" ("id" SERIAL NOT NULL, "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), "conversation_id" integer NOT NULL, "sender_id" character varying(44) NOT NULL, "content" text NOT NULL, "read_at" TIMESTAMP, CONSTRAINT "PK_18325f38ae6de43878487eff986" PRIMARY KEY ("id"))`,
		);
		await queryRunner.query(
			`CREATE TYPE "public"."bookings_status_enum" AS ENUM('0', '1', '2', '3', '4', '5', '6', '7', '8')`,
		);
		await queryRunner.query(
			`CREATE TABLE "bookings" ("created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), "id_pda" character varying(44) NOT NULL, "property_pda" character varying(44) NOT NULL, "guest_profile_pda" character varying(44) NOT NULL, "host_profile_pda" character varying(44) NOT NULL, "escrow" character varying(44) NOT NULL, "total_price" bigint NOT NULL, "check_in" bigint NOT NULL, "check_out" bigint NOT NULL, "check_in_date" date NOT NULL, "check_out_date" date NOT NULL, "status" "public"."bookings_status_enum" NOT NULL, "resellable" boolean NOT NULL DEFAULT false, CONSTRAINT "UQ_0196167691fbd66290d032503d2" UNIQUE ("escrow"), CONSTRAINT "PK_2a00350edf52a3aff839de24fc4" PRIMARY KEY ("id_pda"))`,
		);
		await queryRunner.query(
			`CREATE TABLE "reviews" ("id" SERIAL NOT NULL, "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), "user_pda" character varying(44) NOT NULL, "booking_pda" character varying(44) NOT NULL, "property_pda" character varying(44) NOT NULL, "reviewer_pda" character varying(44) NOT NULL, "is_host_review" boolean NOT NULL DEFAULT false, "score" smallint NOT NULL, "comment" character varying(1000) NOT NULL, CONSTRAINT "PK_231ae565c273ee700b283f15c1d" PRIMARY KEY ("id"))`,
		);
		await queryRunner.query(
			`CREATE TYPE "public"."disputes_opened_by_enum" AS ENUM('0', '1')`,
		);
		await queryRunner.query(
			`CREATE TYPE "public"."disputes_state_enum" AS ENUM('0', '1', '2', '3', '4')`,
		);
		await queryRunner.query(
			`CREATE TYPE "public"."disputes_judgement_enum" AS ENUM('0', '1', '2', '3')`,
		);
		await queryRunner.query(
			`CREATE TYPE "public"."disputes_severity_enum" AS ENUM('0', '1', '2')`,
		);
		await queryRunner.query(
			`CREATE TABLE "disputes" ("created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), "dispute_pda" character varying(44) NOT NULL, "booking_pda" character varying(44) NOT NULL, "opened_by" "public"."disputes_opened_by_enum" NOT NULL, "opened_at" bigint NOT NULL, "opened_at_date" date NOT NULL, "state" "public"."disputes_state_enum" NOT NULL, "judgement" "public"."disputes_judgement_enum", "severity" "public"."disputes_severity_enum", CONSTRAINT "UQ_9fbfea28ca035ee1e7de6fc9ff7" UNIQUE ("booking_pda"), CONSTRAINT "REL_9fbfea28ca035ee1e7de6fc9ff" UNIQUE ("booking_pda"), CONSTRAINT "PK_057cd5ebbf492758b1885d36a93" PRIMARY KEY ("dispute_pda"))`,
		);
		await queryRunner.query(
			`ALTER TABLE "properties" ADD CONSTRAINT "FK_dd7a7f1c4f8e1676993489a4ed3" FOREIGN KEY ("host_id") REFERENCES "users"("owner") ON DELETE NO ACTION ON UPDATE NO ACTION`,
		);
		await queryRunner.query(
			`ALTER TABLE "conversations" ADD CONSTRAINT "FK_adf10dde4bcc6e4bc8bd4abf266" FOREIGN KEY ("guest_id") REFERENCES "users"("owner") ON DELETE NO ACTION ON UPDATE NO ACTION`,
		);
		await queryRunner.query(
			`ALTER TABLE "conversations" ADD CONSTRAINT "FK_69b003269a8017ff3b381f81713" FOREIGN KEY ("host_id") REFERENCES "users"("owner") ON DELETE NO ACTION ON UPDATE NO ACTION`,
		);
		await queryRunner.query(
			`ALTER TABLE "conversations" ADD CONSTRAINT "FK_6617752f7f361d644bea8fbe689" FOREIGN KEY ("property_id") REFERENCES "properties"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
		);
		await queryRunner.query(
			`ALTER TABLE "messages" ADD CONSTRAINT "FK_3bc55a7c3f9ed54b520bb5cfe23" FOREIGN KEY ("conversation_id") REFERENCES "conversations"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
		);
		await queryRunner.query(
			`ALTER TABLE "messages" ADD CONSTRAINT "FK_22133395bd13b970ccd0c34ab22" FOREIGN KEY ("sender_id") REFERENCES "users"("owner") ON DELETE NO ACTION ON UPDATE NO ACTION`,
		);
		await queryRunner.query(
			`ALTER TABLE "bookings" ADD CONSTRAINT "FK_126980ce4bcf8155293c0a0f5cd" FOREIGN KEY ("property_pda") REFERENCES "properties"("pda") ON DELETE NO ACTION ON UPDATE NO ACTION`,
		);
		await queryRunner.query(
			`ALTER TABLE "bookings" ADD CONSTRAINT "FK_25b790d3dfdf345b84a3f175853" FOREIGN KEY ("guest_profile_pda") REFERENCES "users"("user_profile") ON DELETE NO ACTION ON UPDATE NO ACTION`,
		);
		await queryRunner.query(
			`ALTER TABLE "bookings" ADD CONSTRAINT "FK_943c5f3ca2f80af5b536084fb86" FOREIGN KEY ("host_profile_pda") REFERENCES "users"("user_profile") ON DELETE NO ACTION ON UPDATE NO ACTION`,
		);
		await queryRunner.query(
			`ALTER TABLE "reviews" ADD CONSTRAINT "FK_93e036f6bd87719b2162109914a" FOREIGN KEY ("user_pda") REFERENCES "users"("owner") ON DELETE NO ACTION ON UPDATE NO ACTION`,
		);
		await queryRunner.query(
			`ALTER TABLE "reviews" ADD CONSTRAINT "FK_e698fcfd0067056ddd926aecdf7" FOREIGN KEY ("booking_pda") REFERENCES "bookings"("id_pda") ON DELETE NO ACTION ON UPDATE NO ACTION`,
		);
		await queryRunner.query(
			`ALTER TABLE "reviews" ADD CONSTRAINT "FK_b6d2bd7ba0b381fa6dea79eb790" FOREIGN KEY ("property_pda") REFERENCES "properties"("pda") ON DELETE NO ACTION ON UPDATE NO ACTION`,
		);
		await queryRunner.query(
			`ALTER TABLE "reviews" ADD CONSTRAINT "FK_40a9a9e2973625a8b0fb23aa281" FOREIGN KEY ("reviewer_pda") REFERENCES "users"("owner") ON DELETE NO ACTION ON UPDATE NO ACTION`,
		);
		await queryRunner.query(
			`ALTER TABLE "disputes" ADD CONSTRAINT "FK_9fbfea28ca035ee1e7de6fc9ff7" FOREIGN KEY ("booking_pda") REFERENCES "bookings"("id_pda") ON DELETE NO ACTION ON UPDATE NO ACTION`,
		);
	}

	public async down(queryRunner: QueryRunner): Promise<void> {
		await queryRunner.query(
			`ALTER TABLE "disputes" DROP CONSTRAINT "FK_9fbfea28ca035ee1e7de6fc9ff7"`,
		);
		await queryRunner.query(
			`ALTER TABLE "reviews" DROP CONSTRAINT "FK_40a9a9e2973625a8b0fb23aa281"`,
		);
		await queryRunner.query(
			`ALTER TABLE "reviews" DROP CONSTRAINT "FK_b6d2bd7ba0b381fa6dea79eb790"`,
		);
		await queryRunner.query(
			`ALTER TABLE "reviews" DROP CONSTRAINT "FK_e698fcfd0067056ddd926aecdf7"`,
		);
		await queryRunner.query(
			`ALTER TABLE "reviews" DROP CONSTRAINT "FK_93e036f6bd87719b2162109914a"`,
		);
		await queryRunner.query(
			`ALTER TABLE "bookings" DROP CONSTRAINT "FK_943c5f3ca2f80af5b536084fb86"`,
		);
		await queryRunner.query(
			`ALTER TABLE "bookings" DROP CONSTRAINT "FK_25b790d3dfdf345b84a3f175853"`,
		);
		await queryRunner.query(
			`ALTER TABLE "bookings" DROP CONSTRAINT "FK_126980ce4bcf8155293c0a0f5cd"`,
		);
		await queryRunner.query(
			`ALTER TABLE "messages" DROP CONSTRAINT "FK_22133395bd13b970ccd0c34ab22"`,
		);
		await queryRunner.query(
			`ALTER TABLE "messages" DROP CONSTRAINT "FK_3bc55a7c3f9ed54b520bb5cfe23"`,
		);
		await queryRunner.query(
			`ALTER TABLE "conversations" DROP CONSTRAINT "FK_6617752f7f361d644bea8fbe689"`,
		);
		await queryRunner.query(
			`ALTER TABLE "conversations" DROP CONSTRAINT "FK_69b003269a8017ff3b381f81713"`,
		);
		await queryRunner.query(
			`ALTER TABLE "conversations" DROP CONSTRAINT "FK_adf10dde4bcc6e4bc8bd4abf266"`,
		);
		await queryRunner.query(
			`ALTER TABLE "properties" DROP CONSTRAINT "FK_dd7a7f1c4f8e1676993489a4ed3"`,
		);
		await queryRunner.query(`DROP TABLE "disputes"`);
		await queryRunner.query(`DROP TYPE "public"."disputes_severity_enum"`);
		await queryRunner.query(`DROP TYPE "public"."disputes_judgement_enum"`);
		await queryRunner.query(`DROP TYPE "public"."disputes_state_enum"`);
		await queryRunner.query(`DROP TYPE "public"."disputes_opened_by_enum"`);
		await queryRunner.query(`DROP TABLE "reviews"`);
		await queryRunner.query(`DROP TABLE "bookings"`);
		await queryRunner.query(`DROP TYPE "public"."bookings_status_enum"`);
		await queryRunner.query(`DROP TABLE "messages"`);
		await queryRunner.query(`DROP TABLE "conversations"`);
		await queryRunner.query(`DROP TABLE "properties"`);
		await queryRunner.query(`DROP TABLE "users"`);
		await queryRunner.query(`DROP TABLE "admins"`);
		await queryRunner.query(`DROP TYPE "public"."admins_rol_enum"`);
	}
}
