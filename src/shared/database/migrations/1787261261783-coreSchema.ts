import { MigrationInterface, QueryRunner } from 'typeorm';

export class CoreSchema1787261261783 implements MigrationInterface {
	name = 'CoreSchema1787261261783';

	public async up(queryRunner: QueryRunner): Promise<void> {
		await queryRunner.query(
			`ALTER TABLE "bookings" ADD CONSTRAINT "FK_032e5cdec043f8d138ff7452afe" FOREIGN KEY ("property") REFERENCES "properties"("pda") ON DELETE NO ACTION ON UPDATE NO ACTION`,
		);
		await queryRunner.query(
			`ALTER TABLE "bookings" ADD CONSTRAINT "FK_819ea3481bc79493ca06407cd11" FOREIGN KEY ("guest") REFERENCES "users"("owner") ON DELETE NO ACTION ON UPDATE NO ACTION`,
		);
		await queryRunner.query(
			`ALTER TABLE "bookings" ADD CONSTRAINT "FK_bd475cb8178a3b101d849bea058" FOREIGN KEY ("host") REFERENCES "users"("owner") ON DELETE NO ACTION ON UPDATE NO ACTION`,
		);
	}

	public async down(queryRunner: QueryRunner): Promise<void> {
		await queryRunner.query(
			`ALTER TABLE "bookings" DROP CONSTRAINT "FK_bd475cb8178a3b101d849bea058"`,
		);
		await queryRunner.query(
			`ALTER TABLE "bookings" DROP CONSTRAINT "FK_819ea3481bc79493ca06407cd11"`,
		);
		await queryRunner.query(
			`ALTER TABLE "bookings" DROP CONSTRAINT "FK_032e5cdec043f8d138ff7452afe"`,
		);
	}
}
