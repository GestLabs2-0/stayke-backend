import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtModule, JwtService } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';
import { TypeOrmModule } from '@nestjs/typeorm';

import { AdminsRepo } from './adapters/drivens/AdminsRepo.js';
import { AdminController } from './adapters/drivers/AdminController.js';
import { AdminJwtGuard } from './app/auth/AdminJwtGuard.js';
import { AdminJwtStrategy } from './app/auth/AdminJwtStrategy.js';
import { compose, composeAuth } from './app/compositionRoot.js';
import { Admin as AdminEntity } from './entities/admin.entity.js';
import { FOR_ADMIN_AUTH, FOR_MANAGING_ADMINS } from './tokens.js';

@Module({
	imports: [
		PassportModule.register({ defaultStrategy: 'admin-jwt' }),
		TypeOrmModule.forFeature([AdminEntity]),
		JwtModule.registerAsync({
			inject: [ConfigService],
			useFactory: (config: ConfigService) => ({
				secret: config.getOrThrow<string>('JWT_SECRET'),
				signOptions: { expiresIn: '1h' },
			}),
		}),
	],
	controllers: [AdminController],
	providers: [
		AdminJwtStrategy,
		AdminJwtGuard,
		AdminsRepo,
		{
			provide: FOR_MANAGING_ADMINS,
			inject: [AdminsRepo],
			useFactory: (repo: AdminsRepo) => compose(repo),
		},
		{
			provide: FOR_ADMIN_AUTH,
			inject: [AdminsRepo, JwtService],
			useFactory: (repo: AdminsRepo, jwt: JwtService) => composeAuth(repo, jwt),
		},
	],
	exports: [AdminsRepo, AdminJwtGuard],
})
export class AdminModule {}
