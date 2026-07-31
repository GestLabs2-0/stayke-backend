import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import type { Property } from '../../app/schemas/Property.js';
import { Property as PropertyEntity } from '../../entities/property.entity.js';
import type { ForPropertiesRepo } from '../../ports/drivens/ForPropertiesRepo.js';

@Injectable()
export class PropertiesRepo implements ForPropertiesRepo {
	constructor(
		@InjectRepository(PropertyEntity)
		private readonly repo: Repository<PropertyEntity>,
	) {}

	save(property: Property): Promise<Property> {
		const entity = Object.assign(new PropertyEntity(), property);
		return this.repo.save(entity);
	}

	findOne(criteria: Partial<Property>): Promise<Property | null> {
		const where = Object.entries(criteria).map(([key, value]) => ({
			[key]: value,
		}));
		return this.repo.findOne({ where });
	}
}
