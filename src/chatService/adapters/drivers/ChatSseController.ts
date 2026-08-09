import { Controller, Param, ParseIntPipe, Query, Sse } from '@nestjs/common';
import { ApiOperation, ApiParam, ApiQuery, ApiTags } from '@nestjs/swagger';
import { Observable } from 'rxjs';

import { RedisService } from '@/shared/redis/redis.service.js';

interface SseMessage {
	data: string;
}

@ApiTags('Chat')
@Controller('chat')
export class ChatSseController {
	constructor(private readonly redis: RedisService) {}

	@Sse(':propertyId/subscribe')
	@ApiOperation({
		summary: 'Subscribe to chat messages',
		description: 'Opens a Server-Sent Events stream for a guest+property conversation.',
	})
	@ApiParam({ name: 'propertyId', description: 'Property ID', example: 1 })
	@ApiQuery({
		name: 'guest',
		description: 'Guest wallet address (conversation identifier)',
	})
	subscribe(
		@Param('propertyId', ParseIntPipe) propertyId: number,
		@Query('guest') guest: string,
	): Observable<SseMessage> {
		const channel = `chat:${propertyId}:${guest}`;

		return new Observable(subscriber => {
			this.redis
				.subscribe(channel, (_ch, msg) => {
					subscriber.next({ data: msg });
				})
				.catch(err => subscriber.error(err));

			return () => {
				this.redis.unsubscribe(channel).catch(() => {
					// cleanup — ignore errors when connection is already closed
				});
			};
		});
	}
}
