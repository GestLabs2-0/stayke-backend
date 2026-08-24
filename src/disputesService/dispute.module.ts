import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { DisputesRepo } from './adapters/drivens/disputesRepo.service.js';
import { DisputesController } from './adapters/drivers/disputes.controller.js';
import { compose } from './app/compositionRoot.js';
import { Disputes } from './entities/disputes.entity.js';
import { FOR_MANAGING_DISPUTES } from './tokens.js';
import { DisputeSyncWorker } from './workers/disputeSync.worker.js';

@Module({
	imports: [TypeOrmModule.forFeature([Disputes])],
	controllers: [DisputesController],
	providers: [
		DisputesRepo,
		DisputeSyncWorker,
		{
			provide: FOR_MANAGING_DISPUTES,
			inject: [DisputesRepo],
			useFactory: (repo: DisputesRepo) => compose(repo),
		},
	],
})
export class DisputeModule {}
