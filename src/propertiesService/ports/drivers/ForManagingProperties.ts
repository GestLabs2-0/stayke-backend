import type { CreatePropertyType } from '../../app/schemas/CreateProperty.js';
import type { Property } from '../../app/schemas/Property.js';

export interface ForManagingProperties {
	createProperty(data: CreatePropertyType): Promise<Property>;
}
