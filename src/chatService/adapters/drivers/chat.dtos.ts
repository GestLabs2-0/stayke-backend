import { createZodDto } from 'nestjs-zod';

import { CreateConversationSchema } from '../../app/schemas/CreateConversation.js';
import { UpdatePropertyTagSchema } from '../../app/schemas/UpdatePropertyTag.js';

export class CreateConversationDto extends createZodDto(CreateConversationSchema) {}
export class UpdatePropertyTagDto extends createZodDto(UpdatePropertyTagSchema) {}
