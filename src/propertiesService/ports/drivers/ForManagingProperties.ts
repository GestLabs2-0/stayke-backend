import type { CreatePropertyType } from '../../app/schemas/CreateProperty.js';
import type { EditPropertyDto } from '../../app/schemas/EditProperty.js';
import type { Property, PropertyWithHost } from '../../app/schemas/Property.js';
import type { PropertyFilters } from '../../app/schemas/PropertyFilters.js';

export interface ForManagingProperties {
	createProperty(data: CreatePropertyType): Promise<Property>;
	editProperty(id: number, data: EditPropertyDto): Promise<Property>;
	getProperty(pda: string): Promise<PropertyWithHost & { imageUrl: string }>;
	listProperties(limit?: number, offset?: number): Promise<[Property[], number]>;
	filterProperties(
		filters: PropertyFilters,
		limit?: number,
		offset?: number,
	): Promise<[Array<Property & { imageUrl: string }>, number]>;
}
