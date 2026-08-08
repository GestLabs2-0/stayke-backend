import type { JwtService } from '@nestjs/jwt';

import type { ForAdminsRepo } from '../ports/drivens/ForAdminsRepo.js';
import { AdminAuthCore } from './AdminAuthCore.js';
import { AdminCore } from './adminCore.js';

export function compose(repo: ForAdminsRepo) {
	return new AdminCore(repo);
}

export function composeAuth(repo: ForAdminsRepo, jwt: JwtService) {
	return new AdminAuthCore(repo, jwt);
}
