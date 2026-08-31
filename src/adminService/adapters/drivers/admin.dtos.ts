import { createZodDto } from 'nestjs-zod';

import { CreateAdminSchema } from '../../app/schemas/CreateAdmin.js';
import { LoginRequestSchema } from '../../app/schemas/LoginRequest.js';

export class CreateAdminDto extends createZodDto(CreateAdminSchema) {}
export class LoginRequestDto extends createZodDto(LoginRequestSchema) {}
