import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';

import { UsersService } from '@/src/users/api/users.service.js';

interface JwtPayload {
	id: number;
	username: string;
}

interface RequestWithCookies {
	cookies?: Record<string, string>;
}

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
	constructor(
		configService: ConfigService,
		private readonly usersService: UsersService,
	) {
		super({
			jwtFromRequest: ExtractJwt.fromExtractors([
				ExtractJwt.fromAuthHeaderAsBearerToken(),
				(request: RequestWithCookies) => request.cookies?.accessToken ?? null,
			]),
			ignoreExpiration: false,
			secretOrKey: configService.getOrThrow<string>('JWT_SECRET'),
		});
	}

	async validate(payload: JwtPayload) {
		if (typeof payload.id !== 'number' || typeof payload.username !== 'string') {
			throw new UnauthorizedException('No se pudo verificar el token de autenticacion');
		}

		const user = await this.usersService.findById(payload.id);

		if (!user?.active) {
			throw new UnauthorizedException('Usuario no encontrado o inactivo');
		}

		return user;
	}
}
