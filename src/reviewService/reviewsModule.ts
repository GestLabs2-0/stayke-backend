import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { RepoReviews } from './adapters/drivens/repoReviews.js';
import { ReviewsController } from './adapters/drivers/reviews.controller.js';
import { compose } from './app/compositionRoot.js';
import { Reviews as ReviewsEntity } from './entities/reviews.entity.js';
import { FOR_MANAGING_REVIEWS } from './tokens.js';

@Module({
	imports: [TypeOrmModule.forFeature([ReviewsEntity])],
	controllers: [ReviewsController],
	providers: [
		RepoReviews,
		{
			provide: FOR_MANAGING_REVIEWS,
			inject: [RepoReviews],
			useFactory: (repo: RepoReviews) => compose(repo),
		},
	],
})
export class ReviewsModule {}
