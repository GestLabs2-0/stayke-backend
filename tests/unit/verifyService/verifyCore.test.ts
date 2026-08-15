import {
	BadRequestException,
	InternalServerErrorException,
	NotFoundException,
} from '@nestjs/common';

import type { ForDiditClient } from '@/src/shared/didit/didit.interface.js';
import type { ForIdentityOps } from '@/src/shared/solana/solana.interface.js';
import type { User } from '@/src/usersService/app/schemas/User.js';
import type { ForUsersRepo } from '@/src/usersService/ports/drivens/ForUsersRepo.js';
import { VerifyCore } from '@/src/verifyService/app/verifyCore.js';
import { createMock, type Mock } from '@/tests/utils/mock.js';

const OWNER = '9fYLFVoVqwH37C3dyPi6cpeobfbQ2jtLpN5HgAYDDdkm';
const IDENTITY_PDA = '8vHeSbTz5kLXEDTFTtNEdVixr8H7oqNJWPRkyQMCCqyS';
const USER_PROFILE_PDA = 'BpRLT1eF2vGo5wD3hJ6kM9nPxQrStUvW7yZ8aBcD4fGh';

const user: User = {
	owner: OWNER,
	identity: null,
	reputation: OWNER,
	deposited: 0,
	lending: 0,
	staked: 0,
	isVerified: false,
	diditSessionStatus: 'Not Started',
	listings: 0,
	activeStay: null,
	name: 'Juan',
	lastName: 'Perez',
	phone: '1234567890',
	address: 'Calle Falsa 123',
	country: 'AR',
	dateOfBirth: '1995-06-15',
	email: 'juan@example.com',
	userProfile: USER_PROFILE_PDA,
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
	userProfilePda: USER_PROFILE_PDA,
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
		it('debe crear una sesión Didit, guardar el estado y retornar el VerificationSession', async () => {
			mockDidit.createSession.mockResolvedValue(diditSession);
			mockRepo.save.mockResolvedValue(user);

			const result = await core.startVerification(user);

			expect(result).toEqual({
				sessionId: 'session-abc',
				url: 'https://verify.didit.me/session-abc',
				status: 'In Progress',
			});
			expect(mockDidit.createSession).toHaveBeenCalledWith({
				vendor_data: OWNER,
				expected_details: {
					first_name: 'Juan',
					last_name: 'Perez',
					date_of_birth: '1995-06-15',
				},
			});
			expect(mockRepo.save).toHaveBeenCalledWith({
				...user,
				diditSessionStatus: 'In Progress',
			});
		});
	});

	describe('processWebhook', () => {
		it('debe guardar el estado de la sesión y no crear identidad cuando no está aprobada', async () => {
			mockRepo.findOne.mockResolvedValue(user);
			mockRepo.save.mockResolvedValue(user);

			const result = await core.processWebhook(
				'session-abc',
				OWNER,
				'In Progress',
				verificationDoc,
			);

			expect(result).toBeUndefined();
			expect(mockRepo.findOne).toHaveBeenCalledWith({ owner: OWNER });
			expect(mockRepo.save).toHaveBeenCalledWith({
				...user,
				diditSessionStatus: 'In Progress',
			});
			expect(mockSolana.createIdentity).not.toHaveBeenCalled();
			expect(mockSolana.linkIdentity).not.toHaveBeenCalled();
		});

		it('debe lanzar BadRequestException cuando vendorData está vacío', async () => {
			const promise = core.processWebhook('session-abc', '', 'Approved', verificationDoc);

			await expect(promise).rejects.toThrow(BadRequestException);
			await expect(promise).rejects.toThrow('Missing vendor_data in webhook');
			expect(mockRepo.findOne).not.toHaveBeenCalled();
			expect(mockSolana.createIdentity).not.toHaveBeenCalled();
		});

		it('debe lanzar NotFoundException cuando el usuario no existe', async () => {
			mockRepo.findOne.mockResolvedValue(null);

			const promise = core.processWebhook(
				'session-abc',
				OWNER,
				'Approved',
				verificationDoc,
			);

			await expect(promise).rejects.toThrow(NotFoundException);
			await expect(promise).rejects.toThrow('User not found');
			expect(mockSolana.createIdentity).not.toHaveBeenCalled();
		});

		it('debe crear identidad, vincularla y guardar el usuario cuando la sesión es Approved', async () => {
			mockSolana.createIdentity.mockResolvedValue(identityOutput);
			mockSolana.linkIdentity.mockResolvedValue(linkOutput);
			mockRepo.findOne.mockResolvedValue(user);
			mockRepo.save.mockResolvedValue(user);

			await core.processWebhook('session-abc', OWNER, 'Approved', verificationDoc);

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
			expect(mockRepo.save).toHaveBeenCalledTimes(2);
			expect(mockRepo.save).toHaveBeenNthCalledWith(1, {
				...user,
				diditSessionStatus: 'Approved',
			});
			expect(mockRepo.save).toHaveBeenNthCalledWith(2, {
				...user,
				identity: IDENTITY_PDA,
				isVerified: true,
				diditSessionStatus: 'Approved',
			});
		});

		it('debe lanzar NotFoundException si el usuario desaparece después de crear la identidad', async () => {
			mockSolana.createIdentity.mockResolvedValue(identityOutput);
			mockSolana.linkIdentity.mockResolvedValue(linkOutput);

			let findOneCalls = 0;
			mockRepo.findOne.mockImplementation(() => {
				findOneCalls += 1;
				return Promise.resolve(findOneCalls === 1 ? user : null);
			});
			mockRepo.save.mockResolvedValue(user);

			const promise = core.processWebhook(
				'session-abc',
				OWNER,
				'Approved',
				verificationDoc,
			);

			await expect(promise).rejects.toThrow(NotFoundException);
			await expect(promise).rejects.toThrow(`User with owner ${OWNER} not found`);
			expect(mockRepo.save).toHaveBeenCalledTimes(1);
		});

		it('debe registrar la revisión y lanzar InternalServerErrorException cuando falla la creación on-chain', async () => {
			mockRepo.findOne.mockResolvedValue(user);
			mockRepo.save.mockResolvedValue(user);
			mockSolana.createIdentity.mockRejectedValue(new Error('boom'));

			const promise = core.processWebhook(
				'session-abc',
				OWNER,
				'Approved',
				verificationDoc,
			);

			await expect(promise).rejects.toThrow(InternalServerErrorException);
			await expect(promise).rejects.toThrow('Failed to create on-chain identity: boom');
			expect(mockDidit.addSessionReview).toHaveBeenCalledWith(
				'session-abc',
				'Blockchain identity creation failed: boom. Manual review required.',
				'In Review',
			);
			expect(mockSolana.linkIdentity).not.toHaveBeenCalled();
			expect(mockRepo.save).toHaveBeenCalledTimes(1);
		});
	});
});
