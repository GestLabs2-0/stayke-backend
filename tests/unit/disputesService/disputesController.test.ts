import { BadRequestException, NotFoundException } from '@nestjs/common';
import { address } from '@solana/kit';

import {
	DisputeParty,
	DisputeState,
	PenaltySeverity,
} from '@GestLabs2-0/stayke-disputes';
import { BookingStatus } from '@GestLabs2-0/stayke-escrow';
import { DisputesController } from '@/src/disputesService/adapters/drivers/disputes.controller.js';
import type { DisputeType } from '@/src/disputesService/app/schemas/disputes.schemas.js';
import { Judgement } from '@/src/disputesService/entities/disputes.entity.js';
import type { ForManagingDisputes } from '@/src/disputesService/ports/drivers/ForManagingDisputes.js';
import { createMock, Mock } from '@/tests/utils/mock.js';

const VALID_ADDRESS = 'GAk7zcuMHh8XkHSFdWtt4vtiJZPp8MYadiET9KmEvixi';
const VALID_ADDRESS_2 = '2qQusCyYK6Lv8wR2hi3ZNEEJgcTZnKYWo5kDMAZ61Aqj';

const mockDispute = (overrides: Partial<DisputeType> = {}): DisputeType => ({
	disputePda: VALID_ADDRESS,
	bookingPda: VALID_ADDRESS_2,
	booking: {
		idPda: VALID_ADDRESS_2,
		property_pda: VALID_ADDRESS,
		guest_profile_pda: VALID_ADDRESS,
		host_profile_pda: VALID_ADDRESS_2,
		escrow: VALID_ADDRESS,
		totalPrice: 100_000_000,
		checkIn: 1_717_200_000,
		checkOut: 1_717_800_000,
		status: BookingStatus.Disputed,
		resellable: false,
	},
	openedBy: DisputeParty.Guest,
	openedAt: 1_717_200_000,
	openedAtDate: '2024-06-01T00:00:00.000Z',
	judgement: null,
	severity: null,
	state: DisputeState.OpenP2P,
	...overrides,
});

describe('DisputesController', () => {
	let controller: DisputesController;
	let mockCore: Mock<ForManagingDisputes>;

	beforeEach(() => {
		mockCore = createMock<ForManagingDisputes>();
		controller = new DisputesController(mockCore);
	});

	describe('list', () => {
		it('debe llamar a core.getDisputes con filtros vacios y paginacion por defecto', async () => {
			mockCore.getDisputes.mockResolvedValue([[], 0]);

			await controller.list();

			expect(mockCore.getDisputes).toHaveBeenCalledWith({
				severity: undefined,
				judgement: undefined,
				initiator: undefined,
				accused: undefined,
				initiatedAtDate: undefined,
				limit: 10,
				offset: 0,
			});
		});

		it('debe clampiar limit a 100 si excede el maximo', async () => {
			mockCore.getDisputes.mockResolvedValue([[], 0]);

			await controller.list(
				undefined,
				undefined,
				undefined,
				undefined,
				500,
				0,
				undefined,
			);

			expect(mockCore.getDisputes).toHaveBeenCalledWith(
				expect.objectContaining({ limit: 100 }),
			);
		});

		it('debe usar 10 como limit por defecto si es <= 0', async () => {
			mockCore.getDisputes.mockResolvedValue([[], 0]);

			await controller.list(undefined, undefined, undefined, undefined, -5, 0, undefined);

			expect(mockCore.getDisputes).toHaveBeenCalledWith(
				expect.objectContaining({ limit: 10 }),
			);
		});

		it('debe usar 0 como offset por defecto si es negativo', async () => {
			mockCore.getDisputes.mockResolvedValue([[], 0]);

			await controller.list(
				undefined,
				undefined,
				undefined,
				undefined,
				10,
				-10,
				undefined,
			);

			expect(mockCore.getDisputes).toHaveBeenCalledWith(
				expect.objectContaining({ offset: 0 }),
			);
		});

		it('debe pasar todos los filtros al core', async () => {
			mockCore.getDisputes.mockResolvedValue([[], 0]);

			await controller.list(
				'High',
				'GuestFavored',
				address(VALID_ADDRESS),
				address(VALID_ADDRESS_2),
				5,
				10,
				'2024-06-01',
			);

			expect(mockCore.getDisputes).toHaveBeenCalledWith({
				severity: PenaltySeverity.High,
				judgement: Judgement.GuestFavored,
				initiator: address(VALID_ADDRESS),
				accused: address(VALID_ADDRESS_2),
				initiatedAtDate: new Date('2024-06-01'),
				limit: 5,
				offset: 10,
			});
		});

		it('debe rechazar una severidad invalida con BadRequestException', async () => {
			const promise = controller.list('NotASeverity');

			await expect(promise).rejects.toThrow(BadRequestException);
			expect(mockCore.getDisputes).not.toHaveBeenCalled();
		});

		it('debe rechazar un judgement invalido con BadRequestException', async () => {
			const promise = controller.list(undefined, 'NotAJudgement');

			await expect(promise).rejects.toThrow(BadRequestException);
			expect(mockCore.getDisputes).not.toHaveBeenCalled();
		});

		it('debe rechazar una fecha invalida con BadRequestException', async () => {
			const promise = controller.list(
				undefined,
				undefined,
				undefined,
				undefined,
				undefined,
				undefined,
				'not-a-date',
			);

			await expect(promise).rejects.toThrow(BadRequestException);
			expect(mockCore.getDisputes).not.toHaveBeenCalled();
		});

		it('debe retornar respuesta paginada con la estructura correcta', async () => {
			const dispute = mockDispute();
			mockCore.getDisputes.mockResolvedValue([[dispute], 1]);

			const result = await controller.list(
				undefined,
				undefined,
				undefined,
				undefined,
				10,
				0,
				undefined,
			);

			expect(result).toEqual({
				data: [dispute],
				message: 'Disputes retrieved successfully',
				status: true,
				meta: {
					total: 1,
					totalPages: 1,
					page: 1,
					limit: 10,
					hasPreviousPage: false,
					hasNextPage: false,
				},
			});
		});
	});

	describe('getOne', () => {
		it('debe llamar a core.getDispute con el disputePda y retornar el dispute', async () => {
			const dispute = mockDispute();
			mockCore.getDispute.mockResolvedValue(dispute);

			const result = await controller.getOne(address(VALID_ADDRESS));

			expect(mockCore.getDispute).toHaveBeenCalledWith(VALID_ADDRESS);
			expect(result).toEqual({
				data: dispute,
				message: 'Dispute retrieved successfully',
				status: true,
			});
		});

		it('debe propagar errores del core', async () => {
			const error = new NotFoundException('Dispute not found');
			mockCore.getDispute.mockRejectedValue(error);

			await expect(controller.getOne(address(VALID_ADDRESS_2))).rejects.toThrow(
				NotFoundException,
			);
			expect(mockCore.getDispute).toHaveBeenCalledWith(VALID_ADDRESS_2);
		});
	});
});
