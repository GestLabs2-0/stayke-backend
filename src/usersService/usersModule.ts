import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { UsersStayke } from '@/src/users/entities/user.stayke.entity.js';
import { UserRepo } from './adapters/drivens/UsersRepo.js';
import { UserController } from './adapters/drivers/UserController.js';
import { compose } from './app/compositionRoot.js';
import { FOR_MANAGING_USERS } from './tokens.js';

@Module({
	imports: [TypeOrmModule.forFeature([UsersStayke])],
	controllers: [UserController],
	providers: [
		UserRepo,
		{
			provide: FOR_MANAGING_USERS,
			useFactory: (repo: UserRepo) => compose(repo),
			inject: [UserRepo],
		},
	],
})
export class UsersModule {}
