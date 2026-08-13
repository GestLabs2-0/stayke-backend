import type { ForChatRepo } from '../ports/drivens/ForChatRepo.js';
import { ChatCore } from './chatCore.js';

export function compose(repo: ForChatRepo): ChatCore {
	return new ChatCore(repo);
}
