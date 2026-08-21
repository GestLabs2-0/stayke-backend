import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { STORAGE_SERVICE } from '@/shared/storage/storage.constants.js';
import { StrategiesModule } from '@/shared/strategies/strategies.module.js';
import { PropertiesRepo } from './adapters/drivens/PropertiesRepo.js';
import { PropertiesController } from './adapters/drivers/properties.controller.js';
import { compose } from './app/compositionRoot.js';
import { Property as PropertyEntity } from './entities/property.entity.js';
import { FOR_MANAGING_PROPERTIES } from './tokens.js';

@Module({
	imports: [TypeOrmModule.forFeature([PropertyEntity]), StrategiesModule],
	controllers: [PropertiesController],
	providers: [
		PropertiesRepo,
		{
			provide: FOR_MANAGING_PROPERTIES,
			inject: [PropertiesRepo, STORAGE_SERVICE],
			useFactory: (repo: PropertiesRepo, storage) => compose(repo, storage),
		},
	],
})
export class PropertiesModule {}
