import type { StorageService } from '@/src/shared/storage/storage.port.js';
import type { ForPropertiesRepo } from '../ports/drivens/ForPropertiesRepo.js';
import { PropertiesCore } from './propertiesCore.js';

export function compose(
	repo: ForPropertiesRepo,
	storage: StorageService,
): PropertiesCore {
	return new PropertiesCore(repo, storage);
}
