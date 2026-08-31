import type { Admin } from '../../app/schemas/Admin.js';
import type { CreateAdminDto } from '../../app/schemas/CreateAdmin.js';

export interface ForManagingAdmins {
	createAdmin(data: CreateAdminDto): Promise<Admin>;
	getAdmins(limit?: number, offset?: number): Promise<[Admin[], number]>;
	getOneAdmin(criteria: Partial<Admin>): Promise<Admin>;
	deleteAdmin(id: number): Promise<void>;
}
