import jwt from 'jsonwebtoken';

export const DYNAMIC_ENV_ID = 'test-environment-id';

// Par RSA FIJO compartido por todos los e2e. Generar keypairs por archivo con
// vi.hoisted desincroniza firma y verificación cuando el fork de vitest reutiliza
// el registro de módulos entre archivos (fallos flaky "invalid signature" en suite).
export const DYNAMIC_JWT_PUBLIC_KEY = `-----BEGIN PUBLIC KEY-----
MIIBIjANBgkqhkiG9w0BAQEFAAOCAQ8AMIIBCgKCAQEAuBdgkxjlrIaeeKyN0X4Q
L5ciE5g6OluKf5szUrWbGSP5fTGM3EJ5PVoihJ4o4ndIXZgaNkueh2aRELkY9wCD
GzpDQH6INPP5rRxn6e5abg2WAcfjLwouXXYA11TPJ6X2wvOZIfST8snuYyAjkOf+
vfvEs3WCfWTWdVq1mx5MAz0z9G/ld/LdAlhtw0AaGOQSoWg8vh8Yz9sEA5gMcUvJ
GAPPpvps7X9SZ3STsGZqi4UH9CAaLtjaHctbQ+JEgJhvDYgc/e0fboPbkgPaTdi9
hP7cn13HufIXUNPFRbyD1zGMxq3q8GGQQFKjYXkH1OlzGvvspbECEMLt+mAvurW+
BQIDAQAB
-----END PUBLIC KEY-----`;

export const DYNAMIC_JWT_PRIVATE_KEY = `-----BEGIN PRIVATE KEY-----
MIIEvAIBADANBgkqhkiG9w0BAQEFAASCBKYwggSiAgEAAoIBAQC4F2CTGOWshp54
rI3RfhAvlyITmDo6W4p/mzNStZsZI/l9MYzcQnk9WiKEnijid0hdmBo2S56HZpEQ
uRj3AIMbOkNAfog08/mtHGfp7lpuDZYBx+MvCi5ddgDXVM8npfbC85kh9JPyye5j
ICOQ5/69+8SzdYJ9ZNZ1WrWbHkwDPTP0b+V38t0CWG3DQBoY5BKhaDy+HxjP2wQD
mAxxS8kYA8+m+mztf1JndJOwZmqLhQf0IBou2Nody1tD4kSAmG8NiBz97R9ug9uS
A9pN2L2E/tyfXce58hdQ08VFvIPXMYzGrerwYZBAUqNheQfU6XMa++ylsQIQwu36
YC+6tb4FAgMBAAECggEAJgaUKQZTSM4c1VXlTHDjBIWOISiIXI4Un3OuSAchxLFo
40qVK1kixIDGEQk/bjoP7V9SCMWZdyQBUog9ZyYIrtrb0ephFbkQqYis0UYuET4G
rpL8szaB6cXKejA3QxwVyuK5Dqm/1r6N2pVkq1W0icdD9ALRo7es0dxdF2/MaT2E
rlGYAwFHoy9je579YtBic514fIjdwogZNwUcPlmBcnABKs4VjvtkNx0H9+jJObe+
iPepR/VQ+IQmYzYTkyps2PNmf1b6ILW2t7OC50SnMqqHAi85v4I7QroXQvZjvqmG
nd+BfL2w4PQYJoMhZw2GxJjTJznJCxgyFyhjUozWUQKBgQDyedAl8S4+UVFiIel2
HKMoqD+y9lMei8PSXliIiBSmyiTrXAUHDBnj6qCvrls8LRaFNyImwy2+p2puRhp4
wdZEIBiVyufPoHHagXLKtGPHS7XrRUFYMMPRzUfQeWW1Y6WQwZ+0NfgXzpDVeKNQ
KWCaoReBO4KtyGxqUV2m6QCUdQKBgQDCW+wBHdre1mnkxerJmkWNMTdTE4ERAN7D
o6Tc1cGVbLXZQdpfT/uR7SOPa9Iw4RPQhN7bWYCzgOjeI7iMYnzvYALrdHscwt+Y
F7JHzT40zsU50tVFXXgHKAV1T2W8wS4PC8CaEkECM7Oqo4357hLQB7d2w9fHaLHL
C+PbV58RUQKBgDMip1fpFgSEZ7JXToHfJjWDzfMy6XKOrRxnUypv8FMAXGraPCEx
VyBusbZ7AbieFZrAds5P6QzFB7f7xsdisYoqbqTgZqStxHT9SbUf987m05WrRE2R
8yoCrbt0bpOjUR5HByQdIZX7tSWfzGkyYLIbePaDE1sM4nhFcoepqbqlAoGALZsI
K9LnkrZZLrdKOngareDIjJPdCzJbEykI/FCkFf3mRc5wAUFxVHKCj5rLPXDzB1DG
Qk4kJvquqcFUAozxp/GtfbZdVQhdEwEscjC00gtauBDCvn4KNhOsBDTXOI1T02/8
h6qU2oFrPTUXkXfNrkbBQ/r8XOwyG+T0WHmc96ECgYActXZUG1fPcxN0fMyBL+pj
a9cxOSRt76JFND+lRkGvPCRytj/C09+0OJCmsgyi6t2lV53z64NGBO0sMDJprkVn
mDWdcbhh6UKijOh1ybJhpkdCcASWqnT6InCJci3HxEunxXKgnN3sK37vzhz+BUKz
EQqj3+vpRtKUGULACJlebA==
-----END PRIVATE KEY-----`;

export function signDynamicToken(
	address: string,
	privateKeyPem: string = DYNAMIC_JWT_PRIVATE_KEY,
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

export function createJwksRsaMock(publicKeyPem: string = DYNAMIC_JWT_PUBLIC_KEY) {
	return {
		JwksClient: class {
			getSigningKey() {
				return { getPublicKey: () => publicKeyPem };
			}
		},
	};
}
