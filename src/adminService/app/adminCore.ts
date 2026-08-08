import { ConflictException, NotFoundException } from '@nestjs/common';
import bcrypt from 'bcryptjs';

import type { ForAdminsRepo } from '../ports/drivens/ForAdminsRepo.js';
import type { ForManagingAdmins } from '../ports/drivers/ForManagingAdmins.js';
import type { Admin } from './schemas/Admin.js';
import type { CreateAdminDto } from './schemas/CreateAdmin.js';

export class AdminCore implements ForManagingAdmins {
	constructor(private readonly repo: ForAdminsRepo) {}

	async createAdmin(data: CreateAdminDto): Promise<Admin> {
		const normalizedEmail = data.email.toLowerCase();

		const existing = await this.repo.findOne({ email: normalizedEmail });
		if (existing) {
			throw new ConflictException(`El email ${data.email} ya está registrado`);
		}

		const hashedPassword = await this.hashPassword(data.password);

		const newAdmin: Admin = {
			email: normalizedEmail,
			password: hashedPassword,
			rol: data.rol,
		};

		return this.repo.save(newAdmin);
	}

	getAdmins(limit?: number, offset?: number): Promise<[Admin[], number]> {
		return this.repo.find(limit, offset);
	}

	async getOneAdmin(criteria: Partial<Admin>): Promise<Admin> {
		const admin = await this.repo.findOne(criteria);
		if (!admin) {
			throw new NotFoundException('Admin no encontrado');
		}
		return admin;
	}

	async deleteAdmin(id: number): Promise<void> {
		const admin = await this.repo.findOne({ id } as Partial<Admin>);
		if (!admin) {
			throw new NotFoundException(`Admin con id ${id} no encontrado`);
		}
		await this.repo.delete(id);
	}

	private hashPassword(password: string): Promise<string> {
		return bcrypt.hash(password, 10);
	}
}
