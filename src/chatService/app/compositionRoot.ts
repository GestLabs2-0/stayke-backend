import type { StorageService } from '@/src/shared/storage/storage.port.js';
import type { ForChatRepo } from '../ports/drivens/ForChatRepo.js';
import { ChatCore } from './chatCore.js';

export function compose(repo: ForChatRepo, storage: StorageService): ChatCore {
	return new ChatCore(repo, storage);
}
