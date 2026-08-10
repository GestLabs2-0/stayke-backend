import type { Property } from '../../app/schemas/Property.js';

export interface ForPropertiesRepo {
	save(property: Property): Promise<Property>;
	findOne(criteria: Partial<Property>): Promise<Property | null>;
	find(limit?: number, offset?: number): Promise<[Property[], number]>;
}
