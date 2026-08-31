import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { LoggerService } from '../shared/logger/logger.service.js';
import { SolanaService } from '../shared/solana/solana.service.js';
import { DisputesRepo } from './adapters/drivens/disputesRepo.service.js';
import { DisputesController } from './adapters/drivers/disputes.controller.js';
import { compose } from './app/compositionRoot.js';
import { Disputes } from './entities/disputes.entity.js';
import { DISPUTES_SYNC_WORKER, FOR_MANAGING_DISPUTES } from './tokens.js';
import { DisputeSyncWorker } from './workers/disputeSync.worker.js';

@Module({
	imports: [TypeOrmModule.forFeature([Disputes])],
	controllers: [DisputesController],
	providers: [
		DisputesRepo,
		{
			provide: DISPUTES_SYNC_WORKER,
			inject: [SolanaService, DisputesRepo, LoggerService],
			useFactory: (solana: SolanaService, repo: DisputesRepo, logger: LoggerService) =>
				new DisputeSyncWorker(solana, repo, logger),
		},
		{
			provide: FOR_MANAGING_DISPUTES,
			inject: [DisputesRepo],
			useFactory: (repo: DisputesRepo) => compose(repo),
		},
	],
})
export class DisputeModule {}
