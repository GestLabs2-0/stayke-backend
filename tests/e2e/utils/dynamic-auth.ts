import jwt from 'jsonwebtoken';

export const DYNAMIC_ENV_ID = 'test-environment-id';

export function signDynamicToken(
	address: string,
	privateKeyPem: string,
	environmentId: string = DYNAMIC_ENV_ID,
): string {
	return jwt.sign(
		{
			sub: address,
			iss: `app.dynamicauth.com/${environmentId}`,
			scope: 'user:basic',
			verified_credentials: {
				address,
				chain: 'solana',
				id: 'test-credential',
				wallet_name: 'test-wallet',
			},
		},
		privateKeyPem,
		{ algorithm: 'RS256', expiresIn: '1h' },
	);
}

export function createJwksRsaMock(publicKeyPem: string) {
	return {
		JwksClient: class {
			getSigningKey() {
				return { getPublicKey: () => publicKeyPem };
			}
		},
	};
}
