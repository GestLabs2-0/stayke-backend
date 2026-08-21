import { forwardRef, Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { STORAGE_SERVICE } from '@/shared/storage/storage.constants.js';
import { StrategiesModule } from '@/shared/strategies/strategies.module.js';
import { UserRepo } from './adapters/drivens/UsersRepo.js';
import { UserController } from './adapters/drivers/user.controller.js';
import { compose } from './app/compositionRoot.js';
import { UsersStayke } from './entities/user.entity.js';
import { FOR_MANAGING_USERS } from './tokens.js';

@Module({
	imports: [TypeOrmModule.forFeature([UsersStayke]), forwardRef(() => StrategiesModule)],
	controllers: [UserController],
	providers: [
		UserRepo,
		{
			provide: FOR_MANAGING_USERS,
			useFactory: (repo: UserRepo, storage) => compose(repo, storage),
			inject: [UserRepo, STORAGE_SERVICE],
		},
	],
	exports: [UserRepo],
})
export class UsersModule {}
