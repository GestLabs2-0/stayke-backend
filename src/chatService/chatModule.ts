import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { RedisService } from '@/shared/redis/redis.service.js';
import { ChatRepo } from './adapters/drivens/ChatRepo.js';
import { ChatController } from './adapters/drivers/ChatController.js';
import { ChatSseController } from './adapters/drivers/ChatSseController.js';
import { compose } from './app/compositionRoot.js';
import { Message as MessageEntity } from './entities/message.entity.js';
import { FOR_MANAGING_CHAT } from './tokens.js';

@Module({
	imports: [TypeOrmModule.forFeature([MessageEntity])],
	controllers: [ChatController, ChatSseController],
	providers: [
		ChatRepo,
		{
			provide: FOR_MANAGING_CHAT,
			inject: [ChatRepo, RedisService],
			useFactory: (repo: ChatRepo, redis: RedisService) => compose(repo, redis),
		},
	],
})
export class ChatModule {}
