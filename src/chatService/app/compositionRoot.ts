import { RedisService } from '@/shared/redis/redis.service.js';
import type { ForChatRepo } from '../ports/drivens/ForChatRepo.js';
import type { ForManagingChat } from '../ports/drivers/ForManagingChat.js';
import { ChatCore } from './ChatCore.js';

export function compose(repo: ForChatRepo, redis: RedisService): ForManagingChat {
	return new ChatCore(repo, redis);
}
