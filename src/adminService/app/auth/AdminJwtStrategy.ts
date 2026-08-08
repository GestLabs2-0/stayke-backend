import { Inject, Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';

interface AdminJwtPayload {
	sub: number;
	email: string;
	rol: string;
}

@Injectable()
export class AdminJwtStrategy extends PassportStrategy(Strategy, 'admin-jwt') {
	constructor(@Inject(ConfigService) configService: ConfigService) {
		super({
			jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
			ignoreExpiration: false,
			secretOrKey: configService.getOrThrow<string>('JWT_SECRET'),
		});
	}

	validate(payload: AdminJwtPayload) {
		if (!payload.sub || !payload.email || !payload.rol) {
			throw new UnauthorizedException('Token de admin inválido');
		}
		return { sub: payload.sub, email: payload.email, rol: payload.rol };
	}
}
