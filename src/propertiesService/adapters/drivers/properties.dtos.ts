import { createZodDto } from 'nestjs-zod';

import { CreatePropertySchema } from '../../app/schemas/CreateProperty.js';

export class CreatePropertyDto extends createZodDto(CreatePropertySchema) {}
