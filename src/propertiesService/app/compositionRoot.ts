import type { ForPropertiesRepo } from '../ports/drivens/ForPropertiesRepo.js';
import { PropertiesCore } from './propertiesCore.js';

export function compose(repo: ForPropertiesRepo): PropertiesCore {
	return new PropertiesCore(repo);
}
