import { createHash } from 'node:crypto';

import type { ForPropertiesRepo } from '../ports/drivens/ForPropertiesRepo.js';
import type { ForManagingProperties } from '../ports/drivers/ForManagingProperties.js';
import type { CreatePropertyType } from './schemas/CreateProperty.js';
import type { Property } from './schemas/Property.js';

export class PropertiesCore implements ForManagingProperties {
	constructor(private readonly repo: ForPropertiesRepo) {}

	createProperty(data: CreatePropertyType): Promise<Property> {
		const hashedValue = this.hash(data);

		const property: Property = {
			...data,
			hashedValue,
		};

		return this.repo.save(property);
	}

	private hash(data: CreatePropertyType): string {
		const { hostId: _, ...payload } = data;
		const canonical = JSON.stringify(payload, Object.keys(payload).sort());
		return createHash('sha256').update(canonical).digest('hex');
	}
}
