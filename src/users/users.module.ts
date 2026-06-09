import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { UsersService } from './api/users.service.js';
import { User } from './entities/user.entity.js';
import { UsersStaykeModule } from './users.stayke.module.js';

@Module({
	imports: [TypeOrmModule.forFeature([User]), UsersStaykeModule],
	providers: [UsersService],
	exports: [UsersService],
})
export class UsersModule {}
