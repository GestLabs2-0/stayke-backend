import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtModule } from '@nestjs/jwt';
import { TypeOrmModule } from '@nestjs/typeorm';

import { STORAGE_SERVICE } from '@/shared/storage/storage.constants.js';
import { UsersModule } from '@/src/usersService/usersModule.js';
import { StrategiesModule } from '../shared/strategies/strategies.module.js';
import { ChatRepo } from './adapters/drivens/ChatRepo.js';
import { ChatController } from './adapters/drivers/ChatController.js';
import { ChatGateway } from './adapters/drivers/ChatGateway.js';
import { compose } from './app/compositionRoot.js';
import { Conversation as ConversationEntity } from './entities/conversation.entity.js';
import { Message as MessageEntity } from './entities/message.entity.js';
import { FOR_MANAGING_CHAT } from './tokens.js';

@Module({
	imports: [
		TypeOrmModule.forFeature([ConversationEntity, MessageEntity]),
		StrategiesModule,
		UsersModule,
	],
	controllers: [ChatController],
	providers: [
		ChatRepo,
		ChatGateway,
		{
			provide: FOR_MANAGING_CHAT,
			inject: [ChatRepo, STORAGE_SERVICE],
			useFactory: (repo: ChatRepo, storage) => compose(repo, storage),
		},
	],
})
export class ChatModule {}
