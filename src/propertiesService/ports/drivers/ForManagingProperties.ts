import type { CreatePropertyDto } from '../../app/schemas/CreateProperty.js';
import type { Property } from '../../app/schemas/Property.js';

export interface ForManagingProperties {
	createProperty(data: CreatePropertyDto): Promise<Property>;
}
