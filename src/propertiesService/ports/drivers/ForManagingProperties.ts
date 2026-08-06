import type { CreatePropertyDto } from '../../app/schemas/CreateProperty.js';
import type { EditPropertyDto } from '../../app/schemas/EditProperty.js';
import type { Property } from '../../app/schemas/Property.js';
import type { PropertyFilters } from '../../app/schemas/PropertyFilters.js';

export interface ForManagingProperties {
	createProperty(data: CreatePropertyDto): Promise<Property>;
	editProperty(id: number, data: EditPropertyDto): Promise<Property>;
	listProperties(limit?: number, offset?: number): Promise<[Property[], number]>;
	filterProperties(
		filters: PropertyFilters,
		limit?: number,
		offset?: number,
	): Promise<[Property[], number]>;

	getProperty(id: number): Promise<Property & { imageUrl: string }>;
}
