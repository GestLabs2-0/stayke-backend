import type { Admin } from '../../app/schemas/Admin.js';

export interface ForAdminsRepo {
	save(admin: Admin): Promise<Admin>;
	findOne(criteria: Partial<Admin>): Promise<Admin | null>;
	find(limit?: number, offset?: number): Promise<[Admin[], number]>;
	delete(id: number): Promise<void>;
}
