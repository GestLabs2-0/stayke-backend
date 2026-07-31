import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtModule, JwtService } from '@nestjs/jwt';

import { RedisModule } from '@/shared/redis/redis.module.js';
import { RedisService } from '@/shared/redis/redis.service.js';
import { SolanaModule } from '@/shared/solana/solana.module.js';
import { SolanaService } from '@/shared/solana/solana.service.js';
import { StrategiesModule } from '@/shared/strategies/strategies.module.js';
import { UserRepo } from '@/src/usersService/adapters/drivens/UsersRepo.js';
import { UsersModule } from '@/src/usersService/usersModule.js';
import { AuthController } from './adapters/drivers/auth.controller.js';
import { compose } from './app/compositionRoot.js';
import { FOR_MANAGING_AUTH } from './tokens.js';

@Module({
	imports: [
		RedisModule,
		SolanaModule,
		StrategiesModule,
		UsersModule,
		JwtModule.registerAsync({
			inject: [ConfigService],
			useFactory: (config: ConfigService) => ({
				secret: config.getOrThrow<string>('JWT_SECRET'),
				signOptions: { expiresIn: Number(config.getOrThrow<string>('EXPIRES_IN_TOKEN')) },
			}),
		}),
	],
	controllers: [AuthController],
	providers: [
		{
			provide: FOR_MANAGING_AUTH,
			inject: [RedisService, SolanaService, UserRepo, JwtService],
			useFactory: (
				redis: RedisService,
				solana: SolanaService,
				repo: UserRepo,
				jwt: JwtService,
			) => compose(redis, solana, repo, jwt),
		},
	],
})
export class AuthModule {}
