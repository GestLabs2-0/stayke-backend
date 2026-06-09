import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { UsersStaykeService } from './api/users.stayke.service.js';
import { UserStaykeController } from './controllers/user.stayke.controller.js';
import { User_stayke } from './entities/user.stayke.entity.js';

@Module({
	imports: [TypeOrmModule.forFeature([User_stayke])],
	controllers: [UserStaykeController],
	providers: [UsersStaykeService],
	exports: [UsersStaykeService],
})
export class UsersStaykeModule {}
