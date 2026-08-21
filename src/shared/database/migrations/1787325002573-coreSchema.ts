import { MigrationInterface, QueryRunner } from 'typeorm';

export class CoreSchema1787325002573 implements MigrationInterface {
	name = 'CoreSchema1787325002573';

	public async up(queryRunner: QueryRunner): Promise<void> {
		await queryRunner.query(
			`CREATE TABLE "conversations" ("id" SERIAL NOT NULL, "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), "guest_id" character varying(44) NOT NULL, "host_id" character varying(44) NOT NULL, "property_id" integer, CONSTRAINT "UQ_conversation_guest_host" UNIQUE ("guest_id", "host_id"), CONSTRAINT "PK_ee34f4f7ced4ec8681f26bf04ef" PRIMARY KEY ("id"))`,
		);
		await queryRunner.query(
			`CREATE TABLE "messages" ("id" SERIAL NOT NULL, "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), "conversation_id" integer NOT NULL, "sender_id" character varying(44) NOT NULL, "content" text NOT NULL, "read_at" TIMESTAMP, CONSTRAINT "PK_18325f38ae6de43878487eff986" PRIMARY KEY ("id"))`,
		);
		await queryRunner.query(
			`CREATE TYPE "public"."admins_rol_enum" AS ENUM('SUPER_ADMIN', 'ADMIN')`,
		);
		await queryRunner.query(
			`CREATE TABLE "admins" ("id" SERIAL NOT NULL, "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), "email" character varying(255) NOT NULL, "password" character varying(255) NOT NULL, "rol" "public"."admins_rol_enum" NOT NULL DEFAULT 'ADMIN', CONSTRAINT "UQ_051db7d37d478a69a7432df1479" UNIQUE ("email"), CONSTRAINT "PK_e3b38270c97a854c48d2e80874e" PRIMARY KEY ("id"))`,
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
	}

	public async down(queryRunner: QueryRunner): Promise<void> {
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
		await queryRunner.query(`DROP TABLE "admins"`);
		await queryRunner.query(`DROP TYPE "public"."admins_rol_enum"`);
		await queryRunner.query(`DROP TABLE "messages"`);
		await queryRunner.query(`DROP TABLE "conversations"`);
	}
}
