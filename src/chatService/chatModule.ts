import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtModule } from '@nestjs/jwt';
import { TypeOrmModule } from '@nestjs/typeorm';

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
		JwtModule.registerAsync({
			inject: [ConfigService],
			useFactory: (config: ConfigService) => ({
				secret: config.getOrThrow<string>('JWT_SECRET'),
				signOptions: { expiresIn: '15m' },
			}),
		}),
	],
	controllers: [ChatController],
	providers: [
		ChatRepo,
		ChatGateway,
		{
			provide: FOR_MANAGING_CHAT,
			inject: [ChatRepo],
			useFactory: (repo: ChatRepo) => compose(repo),
		},
	],
})
export class ChatModule {}
