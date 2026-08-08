import { createZodDto } from 'nestjs-zod';

import { CreateReviewSchema } from '../../app/schemas/CreateReview.js';

export class CreateReviewDto extends createZodDto(CreateReviewSchema) {}
