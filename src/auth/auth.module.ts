import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtModule } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';

import { UsersModule } from '@/src/users/users.module.js';
import { AuthController } from './api/auth.controller.js';
import { AuthService } from './api/auth.service.js';
import { JwtAuthGuard } from './guards/jwtAuth.guard.js';
import { JwtStrategy } from './strategies/jwt.strategy.js';

@Module({
	imports: [
		UsersModule,
		PassportModule.register({ defaultStrategy: 'jwt' }),
		JwtModule.registerAsync({
			inject: [ConfigService],
			useFactory: (config: ConfigService) => ({
				secret: config.getOrThrow<string>('JWT_SECRET'),
				signOptions: {
					expiresIn: Number(config.getOrThrow<string>('EXPIRES_IN_TOKEN')),
				},
			}),
		}),
	],
	controllers: [AuthController],
	providers: [AuthService, JwtStrategy, JwtAuthGuard],
	exports: [JwtAuthGuard],
})
export class AuthModule {}
