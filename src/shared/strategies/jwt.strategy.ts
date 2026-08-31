import { Inject, Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';

interface JwtPayload {
	address: string;
}

interface RequestWithCookies {
	cookies?: Record<string, string>;
}

// TODO: fix strategy to consult the database
@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy, 'jwt-auth') {
	constructor(@Inject(ConfigService) configService: ConfigService) {
		super({
			jwtFromRequest: ExtractJwt.fromExtractors([
				ExtractJwt.fromAuthHeaderAsBearerToken(),
				(request: RequestWithCookies) => request.cookies?.accessToken ?? null,
			]),
			ignoreExpiration: false,
			secretOrKey: configService.getOrThrow<string>('JWT_SECRET'),
		});
	}

	validate(payload: JwtPayload) {
		if (typeof payload.address !== 'string') {
			throw new UnauthorizedException('Token inválido');
		}

		return { address: payload.address };
	}
}
