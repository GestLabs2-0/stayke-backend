import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { UsersService } from './api/users.service.js';

@Module({
	imports: [TypeOrmModule.forFeature()],
	providers: [UsersService],
	exports: [UsersService],
})
export class UsersModule {}
