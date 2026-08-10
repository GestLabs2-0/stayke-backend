import { createZodDto } from 'nestjs-zod';

import { CreatePropertyNoHostSchema } from '../../app/schemas/CreateProperty.js';

export class CreatePropertyDto extends createZodDto(CreatePropertyNoHostSchema) {}
