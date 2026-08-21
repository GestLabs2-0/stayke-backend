import { UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import bcrypt from 'bcryptjs';

import type { ForAdminsRepo } from '../ports/drivens/ForAdminsRepo.js';
import type { ForAdminAuth } from '../ports/drivers/ForAdminAuth.js';
import type { AdminWithId } from '../types.js';
import type { AuthTokens } from './schemas/AuthTokens.js';
import type { LoginRequestDto } from './schemas/LoginRequest.js';

export class AdminAuthCore implements ForAdminAuth {
	constructor(
		private readonly repo: ForAdminsRepo,
		private readonly jwt: JwtService,
	) {}

	async login(data: LoginRequestDto): Promise<AuthTokens> {
		const admin = (await this.repo.findOne({
			email: data.email.toLowerCase(),
		})) as AdminWithId | null;

		if (!admin) throw new UnauthorizedException('Credenciales inválidas');

		const valid = await bcrypt.compare(data.password, admin.password);
		if (!valid) throw new UnauthorizedException('Credenciales inválidas');

		const payload = { sub: admin.id, email: admin.email, rol: admin.rol };
		const accessToken = this.jwt.sign(payload);
		const refreshToken = this.jwt.sign(payload, { expiresIn: '7d' });

		return { accessToken, refreshToken };
	}
}
