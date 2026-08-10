import { createZodDto } from 'nestjs-zod';

import { DiditWebhookSchema } from '../../app/schemas/DiditWebhook.js';

export class DiditWebhookDto extends createZodDto(DiditWebhookSchema) {}
