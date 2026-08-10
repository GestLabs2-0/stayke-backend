import { ConfigService } from '@nestjs/config';
import type { FastifyReply } from 'fastify';

import { AuthController } from '@/src/authService/adapters/drivers/auth.controller.js';
import type { AuthTokens } from '@/src/authService/app/schemas/AuthTokens.js';
import type { NonceResponse } from '@/src/authService/app/schemas/NonceResponse.js';
import type { ForManagingAuth } from '@/src/authService/ports/drivers/ForManagingAuth.js';
import { createMock, Mock } from '@/tests/utils/mock.js';

const VALID_ADDRESS = '9fYLFVoVqwH37C3dyPi6cpeobfbQ2jtLpN5HgAYDDdkm';
const VALID_SIGNATURE = '5t7R8...';

const mockNonceResponse: NonceResponse = {
	message: 'Stayke Auth - Nonce: abc123',
	expiresAt: '2026-07-14T12:00:00Z',
};

const mockAuthTokens: AuthTokens = {
	accessToken: 'eyJ...',
	refreshToken: 'sess_abc...',
};

describe('AuthController', () => {
	let controller: AuthController;
	let mockAuth: Mock<ForManagingAuth>;
	let mockConfigService: Mock<ConfigService>;
	let mockReply: { setCookie: ReturnType<typeof vi.fn> };

	beforeEach(() => {
		mockReply = { setCookie: vi.fn() };
		mockAuth = createMock<ForManagingAuth>();
		mockConfigService = createMock<ConfigService>();
		controller = new AuthController(mockAuth, mockConfigService);
	});

	describe('getNonce', () => {
		it('should call auth.getNonce with the address', async () => {
			mockAuth.getNonce.mockResolvedValue(mockNonceResponse);

			const _result = await controller.getNonce({
				address: VALID_ADDRESS,
			} as never);

			expect(mockAuth.getNonce).toHaveBeenCalledWith(VALID_ADDRESS);
		});

		it('should return success response with nonce data', async () => {
			mockAuth.getNonce.mockResolvedValue(mockNonceResponse);

			const result = await controller.getNonce({
				address: VALID_ADDRESS,
			} as never);

			expect(result).toEqual({
				status: true,
				data: mockNonceResponse,
				message: 'Nonce generado exitosamente',
			});
		});

		it('should propagate errors from auth.getNonce', async () => {
			const error = new Error('Invalid address');
			mockAuth.getNonce.mockRejectedValue(error);

			await expect(
				controller.getNonce({ address: VALID_ADDRESS } as never),
			).rejects.toThrow(error);
		});
	});

	describe('login', () => {
		it('should call auth.login with address and signature', async () => {
			mockAuth.login.mockResolvedValue(mockAuthTokens);
			mockConfigService.get.mockReturnValue('development');

			await controller.login(
				{ address: VALID_ADDRESS, signature: VALID_SIGNATURE } as never,
				mockReply as unknown as FastifyReply,
			);

			expect(mockAuth.login).toHaveBeenCalledWith(VALID_ADDRESS, VALID_SIGNATURE);
		});

		it('should set accessToken cookie with correct options', async () => {
			mockAuth.login.mockResolvedValue(mockAuthTokens);
			mockConfigService.get.mockReturnValue('development');

			await controller.login(
				{ address: VALID_ADDRESS, signature: VALID_SIGNATURE } as never,
				mockReply as unknown as FastifyReply,
			);

			expect(mockReply.setCookie).toHaveBeenCalledWith(
				'accessToken',
				mockAuthTokens.accessToken,
				{
					httpOnly: true,
					secure: false,
					sameSite: 'lax',
					path: '/',
					maxAge: 900,
				},
			);
		});

		it('should set refreshToken cookie with correct options', async () => {
			mockAuth.login.mockResolvedValue(mockAuthTokens);
			mockConfigService.get.mockReturnValue('development');

			await controller.login(
				{ address: VALID_ADDRESS, signature: VALID_SIGNATURE } as never,
				mockReply as unknown as FastifyReply,
			);

			expect(mockReply.setCookie).toHaveBeenCalledWith(
				'refreshToken',
				mockAuthTokens.refreshToken,
				{
					httpOnly: true,
					secure: false,
					sameSite: 'lax',
					path: '/',
					maxAge: 604_800,
				},
			);
		});

		it('should set secure cookies in production', async () => {
			mockAuth.login.mockResolvedValue(mockAuthTokens);
			mockConfigService.get.mockReturnValue('production');

			await controller.login(
				{ address: VALID_ADDRESS, signature: VALID_SIGNATURE } as never,
				mockReply as unknown as FastifyReply,
			);

			expect(mockReply.setCookie).toHaveBeenCalledWith(
				'accessToken',
				expect.any(String),
				expect.objectContaining({ secure: true }),
			);

			expect(mockReply.setCookie).toHaveBeenCalledWith(
				'refreshToken',
				expect.any(String),
				expect.objectContaining({ secure: true }),
			);
		});

		it('should return success response with auth tokens', async () => {
			mockAuth.login.mockResolvedValue(mockAuthTokens);
			mockConfigService.get.mockReturnValue('development');

			const result = await controller.login(
				{ address: VALID_ADDRESS, signature: VALID_SIGNATURE } as never,
				mockReply as unknown as FastifyReply,
			);

			expect(result).toEqual({
				status: true,
				data: mockAuthTokens,
				message: 'Sesión iniciada exitosamente',
			});
		});

		it('should propagate errors from auth.login', async () => {
			const error = new Error('Invalid signature');
			mockAuth.login.mockRejectedValue(error);
			mockConfigService.get.mockReturnValue('development');

			await expect(
				controller.login(
					{ address: VALID_ADDRESS, signature: VALID_SIGNATURE } as never,
					mockReply as unknown as FastifyReply,
				),
			).rejects.toThrow(error);
		});
	});

	describe('logout', () => {
		it('should clear accessToken cookie', () => {
			mockConfigService.get.mockReturnValue('development');

			controller.logout(mockReply as unknown as FastifyReply);

			expect(mockReply.setCookie).toHaveBeenCalledWith('accessToken', '', {
				httpOnly: true,
				secure: false,
				sameSite: 'lax',
				path: '/',
				maxAge: 0,
			});
		});

		it('should clear refreshToken cookie', () => {
			mockConfigService.get.mockReturnValue('development');

			controller.logout(mockReply as unknown as FastifyReply);

			expect(mockReply.setCookie).toHaveBeenCalledWith('refreshToken', '', {
				httpOnly: true,
				secure: false,
				sameSite: 'lax',
				path: '/',
				maxAge: 0,
			});
		});

		it('should set secure: true in production when clearing cookies', () => {
			mockConfigService.get.mockReturnValue('production');

			controller.logout(mockReply as unknown as FastifyReply);

			expect(mockReply.setCookie).toHaveBeenCalledWith(
				'accessToken',
				'',
				expect.objectContaining({ secure: true }),
			);

			expect(mockReply.setCookie).toHaveBeenCalledWith(
				'refreshToken',
				'',
				expect.objectContaining({ secure: true }),
			);
		});

		it('should return success response', () => {
			mockConfigService.get.mockReturnValue('development');

			const result = controller.logout(mockReply as unknown as FastifyReply);

			expect(result).toEqual({
				status: true,
				data: null,
				message: 'Sesión cerrada exitosamente',
			});
		});
	});
});

// TODO: missing register endpoint
