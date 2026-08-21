import type { AuthTokens } from '../../app/schemas/AuthTokens.js';
import type { LoginRequestDto } from '../../app/schemas/LoginRequest.js';

export interface ForAdminAuth {
	login(data: LoginRequestDto): Promise<AuthTokens>;
}
