import { createZodDto } from 'nestjs-zod';

import { CreateUserSchema } from '../../app/schemas/CreateUser.js';
import { EditUserSchema } from '../../app/schemas/EditUser.js';

export class CreateUserDto extends createZodDto(CreateUserSchema) {}
export class EditUserDto extends createZodDto(EditUserSchema) {}
