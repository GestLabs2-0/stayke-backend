import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddBookingCheckInOutDates1787778000000 implements MigrationInterface {
	name = 'AddBookingCheckInOutDates1787778000000';

	public async up(queryRunner: QueryRunner): Promise<void> {
		await queryRunner.query(`ALTER TABLE "bookings" ADD "check_in_date" date`);
		await queryRunner.query(
			`UPDATE "bookings" SET "check_in_date" = (to_timestamp("check_in") AT TIME ZONE 'UTC')::date WHERE "check_in_date" IS NULL`,
		);
		await queryRunner.query(
			`ALTER TABLE "bookings" ALTER COLUMN "check_in_date" SET NOT NULL`,
		);

		await queryRunner.query(`ALTER TABLE "bookings" ADD "check_out_date" date`);
		await queryRunner.query(
			`UPDATE "bookings" SET "check_out_date" = (to_timestamp("check_out") AT TIME ZONE 'UTC')::date WHERE "check_out_date" IS NULL`,
		);
		await queryRunner.query(
			`ALTER TABLE "bookings" ALTER COLUMN "check_out_date" SET NOT NULL`,
		);
	}

	public async down(queryRunner: QueryRunner): Promise<void> {
		await queryRunner.query(`ALTER TABLE "bookings" DROP COLUMN "check_in_date"`);
		await queryRunner.query(`ALTER TABLE "bookings" DROP COLUMN "check_out_date"`);
	}
}
