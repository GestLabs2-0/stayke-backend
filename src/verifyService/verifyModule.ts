import { Module } from '@nestjs/common';

import { DiditModule } from '@/shared/didit/didit.module.js';
import { DiditService } from '@/shared/didit/didit.service.js';
import { SolanaModule } from '@/shared/solana/solana.module.js';
import { SolanaService } from '@/shared/solana/solana.service.js';
import { StrategiesModule } from '@/shared/strategies/strategies.module.js';
import { UserRepo } from '@/src/usersService/adapters/drivens/UsersRepo.js';
import { UsersModule } from '@/src/usersService/usersModule.js';
import { VerifyController } from './adapters/drivers/verify.controller.js';
import { compose } from './app/compositionRoot.js';
import { FOR_MANAGING_VERIFICATION } from './tokens.js';

@Module({
	imports: [DiditModule, SolanaModule, StrategiesModule, UsersModule],
	controllers: [VerifyController],
	providers: [
		{
			provide: FOR_MANAGING_VERIFICATION,
			inject: [SolanaService, DiditService, UserRepo],
			useFactory: (solana: SolanaService, didit: DiditService, repo: UserRepo) =>
				compose(solana, didit, repo),
		},
	],
})
export class VerifyModule {}
