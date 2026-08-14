import { forwardRef, Global, Module } from '@nestjs/common';
import { PassportModule } from '@nestjs/passport';

import { UsersModule } from '@/src/usersService/usersModule.js';
import { JwtAuthGuard } from '../guards/jwtAuth.guard.js';
import { JwtAuthDynamicGuard } from '../guards/jwtAuthDynamic.guard.js';
import { JwtStrategy } from './jwt.strategy.js';
import { JwtStrategyDynamic } from './jwtDynamic.strategy.js';

@Global()
@Module({
	imports: [
		PassportModule.register({ defaultStrategy: 'dynamic-jwt' }),
		forwardRef(() => UsersModule),
	],
	providers: [JwtStrategyDynamic, JwtStrategy, JwtAuthGuard, JwtAuthDynamicGuard],
	exports: [JwtAuthGuard, JwtAuthDynamicGuard],
})
export class StrategiesModule {}
