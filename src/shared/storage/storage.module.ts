import { Global, Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

import { S3StorageService } from './s3-storage.service.js';
import { STORAGE_SERVICE } from './storage.constants.js';

@Global()
@Module({
	providers: [
		S3StorageService,
		{
			provide: STORAGE_SERVICE,
			useFactory: (config: ConfigService) => new S3StorageService(config),
			inject: [ConfigService],
		},
	],
	exports: [STORAGE_SERVICE],
})
export class StorageModule {}
