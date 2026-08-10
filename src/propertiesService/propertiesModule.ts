import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { StrategiesModule } from '@/shared/strategies/strategies.module.js';
import { PropertiesRepo } from './adapters/drivens/PropertiesRepo.js';
import { PropertiesController } from './adapters/drivers/PropertiesController.js';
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
			inject: [PropertiesRepo],
			useFactory: (repo: PropertiesRepo) => compose(repo),
		},
	],
})
export class PropertiesModule {}
