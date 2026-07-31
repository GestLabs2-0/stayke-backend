import { createZodDto } from 'nestjs-zod';

import { CreatePropertySchema } from '../../app/schemas/CreateProperty.js';
import { EditPropertySchema } from '../../app/schemas/EditProperty.js';

export class CreatePropertyDto extends createZodDto(CreatePropertySchema) {}
export class EditPropertyDto extends createZodDto(EditPropertySchema) {}
