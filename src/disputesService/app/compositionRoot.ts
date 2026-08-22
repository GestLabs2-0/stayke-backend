import type { ForDisputesRepo } from '../ports/drivens/ForDisputesRepo.js';
import { DisputeCore } from './dispute.core.js';

export function compose(repo: ForDisputesRepo): DisputeCore {
	return new DisputeCore(repo);
}
