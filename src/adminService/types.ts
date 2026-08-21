import type { Admin } from './app/schemas/Admin.js';

export type AdminWithId = Admin & { id: number };
