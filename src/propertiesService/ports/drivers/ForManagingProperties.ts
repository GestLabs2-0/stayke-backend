import type { CreatePropertyType } from '../../app/schemas/CreateProperty.js';
import type { EditPropertyDto } from '../../app/schemas/EditProperty.js';
import type { Property } from '../../app/schemas/Property.js';

export interface ForManagingProperties {
	createProperty(data: CreatePropertyType): Promise<Property>;
	editProperty(id: number, data: EditPropertyDto): Promise<Property>;
	listProperties(limit?: number, offset?: number): Promise<[Property[], number]>;
}
