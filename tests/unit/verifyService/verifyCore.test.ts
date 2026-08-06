import { BadRequestException, NotFoundException } from '@nestjs/common';

import type { ForDiditClient } from '@/src/shared/didit/didit.interface.js';
import type { ForIdentityOps } from '@/src/shared/solana/solana.interface.js';
import type { ForUsersRepo } from '@/src/usersService/ports/drivens/ForUsersRepo.js';
import { VerifyCore } from '@/src/verifyService/app/verifyCore.js';
import { createMock, type Mock } from '@/tests/utils/mock.js';

const OWNER = '9fYLFVoVqwH37C3dyPi6cpeobfbQ2jtLpN5HgAYDDdkm';
const IDENTITY_PDA = '8vHeSbTz5kLXEDTFTtNEdVixr8H7oqNJWPRkyQMCCqyS';

const user = {
	owner: OWNER,
	identity: '',
	reputation: '6zL8jGvB3oPx1qRfT9yWkNcAeU5mJsVhD7rXnF2pCtQb',
	deposited: '6zL8jGvB3oPx1qRfT9yWkNcAeU5mJsVhD7rXnF2pCtQb',
	lending: null,
	staked: null,
	isVerified: false,
	listings: null,
	activeStay: null,
	name: 'Juan',
	lastName: 'Perez',
	dateOfBirth: '1995-06-15',
	email: 'juan@example.com',
};

const diditSession = {
	session_id: 'session-abc',
	session_token: 'tok-123',
	url: 'https://verify.didit.me/session-abc',
	status: 'In Progress' as const,
	workflow_id: 'stayke-v1.0',
	workflow_version: 1,
	vendor_data: OWNER,
	metadata: {},
};

const diditApprovedSession = {
	...diditSession,
	status: 'Approved' as const,
};

const identityOutput = {
	signature:
		'5JqYfTo67JFtFZoqFBpFNRHJ2LbfGTNjNaekXyjRMZxoBqu3GqwpE6pdGRx83b4m8NME3fBEAfXTTGPfn1ZPPg7B',
	identityPda: IDENTITY_PDA,
	id: new Uint8Array([1, 2, 3]),
};

const linkOutput = {
	signature:
		'3nqYfTo67JFtFZoqFBpFNRHJ2LbfGTNjNaekXyjRMZxoBqu3GqwpE6pdGRx83b4m8NME3fBEAfXTTGPfn1ZPPg7C',
	identityPda: IDENTITY_PDA,
	userProfilePda: 'BpRLT1eF2vGo5wD3hJ6kM9nPxQrStUvW7yZ8aBcD4fGh',
};

const verificationDoc = {
	country: 'AR',
	docType: 'DNI',
	docNumber: '12345678',
};

describe('VerifyCore', () => {
	let core: VerifyCore;
	let mockSolana: Mock<ForIdentityOps>;
	let mockDidit: Mock<ForDiditClient>;
	let mockRepo: Mock<ForUsersRepo>;

	beforeEach(() => {
		mockSolana = createMock<ForIdentityOps>();
		mockDidit = createMock<ForDiditClient>();
		mockRepo = createMock<ForUsersRepo>();
		core = new VerifyCore(mockSolana, mockDidit, mockRepo);
	});

	describe('startVerification', () => {
		it('debe crear una sesión Didit y retornar el VerificationSession', async () => {
			mockRepo.findOne.mockResolvedValue(user);
			mockDidit.createSession.mockResolvedValue(diditSession);

			const result = await core.startVerification(OWNER);

			expect(result).toEqual({
				sessionId: 'session-abc',
				url: 'https://verify.didit.me/session-abc',
				status: 'In Progress',
			});
			expect(mockRepo.findOne).toHaveBeenCalledWith({ owner: OWNER });
			expect(mockDidit.createSession).toHaveBeenCalledWith({
				workflow_id: 'stayke-v1.0',
				vendor_data: OWNER,
				expected_details: {
					first_name: 'Juan',
					last_name: 'Perez',
					date_of_birth: '1995-06-15',
				},
			});
		});

		it('debe lanzar NotFoundException cuando el usuario no existe', async () => {
			mockRepo.findOne.mockResolvedValue(null);

			await expect(core.startVerification(OWNER)).rejects.toThrow(NotFoundException);
			await expect(core.startVerification(OWNER)).rejects.toThrow(
				`User with owner ${OWNER} not found`,
			);
			expect(mockDidit.createSession).not.toHaveBeenCalled();
		});
	});

	describe('processWebhook', () => {
		it('debe retornar isVerified=false cuando la sesión no está aprobada', async () => {
			mockDidit.getSessionStatus.mockResolvedValue(diditSession);

			const result = await core.processWebhook('session-abc', OWNER, verificationDoc);

			expect(result).toEqual({ isVerified: false, identity: null });
			expect(mockDidit.getSessionStatus).toHaveBeenCalledWith('session-abc');
			expect(mockSolana.createIdentity).not.toHaveBeenCalled();
		});

		it('debe lanzar BadRequestException cuando vendorData está vacío y la sesión está aprobada', async () => {
			mockDidit.getSessionStatus.mockResolvedValue(diditApprovedSession);

			await expect(
				core.processWebhook('session-abc', '', verificationDoc),
			).rejects.toThrow(BadRequestException);
			await expect(
				core.processWebhook('session-abc', '', verificationDoc),
			).rejects.toThrow('Missing vendor_data in webhook');
		});

		it('debe crear identidad, vincularla y guardar el usuario cuando la sesión es Approved', async () => {
			mockDidit.getSessionStatus.mockResolvedValue(diditApprovedSession);
			mockSolana.createIdentity.mockResolvedValue(identityOutput);
			mockSolana.linkIdentity.mockResolvedValue(linkOutput);
			mockRepo.findOne.mockResolvedValue(user);
			mockRepo.save.mockResolvedValue({
				...user,
				identity: IDENTITY_PDA,
				isVerified: true,
			});

			const result = await core.processWebhook('session-abc', OWNER, verificationDoc);

			expect(result).toEqual({
				isVerified: true,
				identity: IDENTITY_PDA,
			});
			expect(mockSolana.createIdentity).toHaveBeenCalledWith({
				country: 'AR',
				docType: 'DNI',
				docNumber: '12345678',
			});
			expect(mockSolana.linkIdentity).toHaveBeenCalledWith({
				id: identityOutput.id,
				authority: OWNER,
			});
			expect(mockRepo.findOne).toHaveBeenCalledWith({ owner: OWNER });
			expect(mockRepo.save).toHaveBeenCalledWith({
				...user,
				identity: IDENTITY_PDA,
				isVerified: true,
			});
		});

		it('debe lanzar NotFoundException cuando el usuario no existe después de crear la identidad', async () => {
			mockDidit.getSessionStatus.mockResolvedValue(diditApprovedSession);
			mockSolana.createIdentity.mockResolvedValue(identityOutput);
			mockSolana.linkIdentity.mockResolvedValue(linkOutput);
			mockRepo.findOne.mockResolvedValue(null);

			await expect(
				core.processWebhook('session-abc', OWNER, verificationDoc),
			).rejects.toThrow(NotFoundException);
			await expect(
				core.processWebhook('session-abc', OWNER, verificationDoc),
			).rejects.toThrow(`User with owner ${OWNER} not found`);
			expect(mockRepo.save).not.toHaveBeenCalled();
		});
	});

	describe('getProgress', () => {
		it('debe retornar el progreso de verificación para un usuario verificado', async () => {
			const verifiedUser = { ...user, isVerified: true, identity: IDENTITY_PDA };
			mockRepo.findOne.mockResolvedValue(verifiedUser);

			const result = await core.getProgress(OWNER);

			expect(result).toEqual({
				isVerified: true,
				identity: IDENTITY_PDA,
			});
			expect(mockRepo.findOne).toHaveBeenCalledWith({ owner: OWNER });
		});

		it('debe retornar isVerified=false e identity=null para un usuario no verificado', async () => {
			mockRepo.findOne.mockResolvedValue(user);

			const result = await core.getProgress(OWNER);

			expect(result).toEqual({
				isVerified: false,
				identity: null,
			});
		});

		it('debe lanzar NotFoundException cuando el usuario no existe', async () => {
			mockRepo.findOne.mockResolvedValue(null);

			await expect(core.getProgress(OWNER)).rejects.toThrow(NotFoundException);
			await expect(core.getProgress(OWNER)).rejects.toThrow(
				`User with owner ${OWNER} not found`,
			);
		});
	});
});
