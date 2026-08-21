import { createZodDto } from 'nestjs-zod';

import { CreateReviewSchema } from '../../app/schemas/CreateReview.js';

const createOmitReviwer = CreateReviewSchema.omit({ reviewerPda: true });

export class CreateReviewDto extends createZodDto(createOmitReviwer) {}
