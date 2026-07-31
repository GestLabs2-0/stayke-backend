import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PassportStrategy } from '@nestjs/passport';
import { JwksClient } from 'jwks-rsa';
import { ExtractJwt, Strategy } from 'passport-jwt';

import { UserRepo } from '@/src/usersService/adapters/drivens/UsersRepo.js';
import { User } from '@/src/usersService/app/schemas/User.js';

interface DynamicJwtPayload {
	sub: string;
	iss: string;
	scope: string;
	email?: string;
	verified_credentials: {
		address: string;
		chain: string;
		id: string;
		wallet_name: string;
	};
}

@Injectable()
export class JwtStrategyDynamic extends PassportStrategy(Strategy, 'dynamic-jwt') {
	constructor(
		configService: ConfigService,
		// TODO: implement interface
		private readonly userRepo: UserRepo,
	) {
		const environmentId = configService.getOrThrow<string>('DYNAMIC_ENVIRONMENT_ID');
		const jwksClient = new JwksClient({
			jwksUri: `https://app.dynamicauth.com/api/v0/sdk/${environmentId}/.well-known/jwks`,
			cache: true,
			rateLimit: true,
			cacheMaxEntries: 5,
			cacheMaxAge: 600_000,
		});
		super({
			jwtFromRequest: ExtractJwt.fromExtractors([
				(request: { cookies?: Record<string, string> }) =>
					request.cookies?.DYNAMIC_JWT_TOKEN ?? null,
			]),
			ignoreExpiration: false,
			algorithms: ['RS256'],
			issuer: `app.dynamicauth.com/${environmentId}`,
			secretOrKeyProvider: async (
				_request,
				_rawJwtToken: string,
				done: (err: Error | null | unknown, secretOrKey?: string | Buffer) => unknown,
			) => {
				try {
					const key = await jwksClient.getSigningKey();
					done(null, key.getPublicKey());
				} catch (err: unknown) {
					done(err);
				}
			},
		});
	}

	async validate(payload: DynamicJwtPayload) {
		if (!(payload.scope ?? '').split(' ').includes('user:basic')) {
			throw new UnauthorizedException('Authentication incomplete');
		}

		let user: User | null;

		if (!payload.email) {
			user = await this.userRepo.findOne({ email: payload.email });
		} else {
			user = await this.userRepo.findOne({
				owner: payload.verified_credentials.address,
			});
		}

		if (!user) {
			throw new UnauthorizedException('Usuario no existe');
		}

		return {
			dynamicUserId: payload.sub,
			verifiedCredentials: payload.verified_credentials,
			user,
		};
	}
}
