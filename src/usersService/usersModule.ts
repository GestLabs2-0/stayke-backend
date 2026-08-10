import { forwardRef, Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { StrategiesModule } from '@/shared/strategies/strategies.module.js';
import { UserRepo } from './adapters/drivens/UsersRepo.js';
import { UserController } from './adapters/drivers/user.controller.js';
import { compose } from './app/compositionRoot.js';
import { UsersStayke } from './entities/user.stayke.entity.js';
import { FOR_MANAGING_USERS } from './tokens.js';

@Module({
	imports: [TypeOrmModule.forFeature([UsersStayke]), forwardRef(() => StrategiesModule)],
	controllers: [UserController],
	providers: [
		UserRepo,
		{
			provide: FOR_MANAGING_USERS,
			useFactory: (repo: UserRepo) => compose(repo),
			inject: [UserRepo],
		},
	],
	exports: [UserRepo],
})
export class UsersModule {}
