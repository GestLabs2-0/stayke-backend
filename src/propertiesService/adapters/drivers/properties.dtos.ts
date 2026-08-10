import { createZodDto } from 'nestjs-zod';

import { CreatePropertyNoHostSchema } from '../../app/schemas/CreateProperty.js';
import { EditPropertySchema } from '../../app/schemas/EditProperty.js';

export class CreatePropertyDto extends createZodDto(CreatePropertyNoHostSchema) {}
export class EditPropertyDto extends createZodDto(EditPropertySchema) {}
