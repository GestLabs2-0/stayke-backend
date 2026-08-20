import { MigrationInterface, QueryRunner } from 'typeorm';

export class CoreSchema1787262994151 implements MigrationInterface {
	name = 'CoreSchema1787262994151';

	public async up(queryRunner: QueryRunner): Promise<void> {
		await queryRunner.query(
			`CREATE TABLE "reviews" ("id" SERIAL NOT NULL, "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), "user_pda" character varying(44) NOT NULL, "booking_pda" character varying(44) NOT NULL, "property_pda" character varying(44) NOT NULL, "reviewer_pda" character varying(44) NOT NULL, "is_host_review" boolean NOT NULL DEFAULT false, "score" smallint NOT NULL, "comment" character varying(1000) NOT NULL, CONSTRAINT "PK_231ae565c273ee700b283f15c1d" PRIMARY KEY ("id"))`,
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
	}

	public async down(queryRunner: QueryRunner): Promise<void> {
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
		await queryRunner.query(`DROP TABLE "reviews"`);
	}
}
