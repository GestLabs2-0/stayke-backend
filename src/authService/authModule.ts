import { Module } from '@nestjs/common';

import { AuthController } from './adapters/drivers/AuthController.js';
import { FOR_MANAGING_AUTH } from './tokens.js';

@Module({
	controllers: [AuthController],
	providers: [
		{
			provide: FOR_MANAGING_AUTH,
			useValue: null,
		},
	],
})
export class AuthModule {}
