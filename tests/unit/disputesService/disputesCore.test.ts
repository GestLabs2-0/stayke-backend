import { BadRequestException, NotFoundException } from '@nestjs/common';

import { DisputeParty, DisputeState } from '@GestLabs2-0/stayke-disputes';
import { BookingStatus } from '@GestLabs2-0/stayke-escrow';
import { DisputeCore } from '@/src/disputesService/app/dispute.core.js';
import type { DisputeType } from '@/src/disputesService/app/schemas/disputes.schemas.js';
import type { ForDisputesRepo } from '@/src/disputesService/ports/drivens/ForDisputesRepo.js';
import { createMock, Mock } from '@/tests/utils/mock.js';

const VALID_ADDRESS = 'GAk7zcuMHh8XkHSFdWtt4vtiJZPp8MYadiET9KmEvixi';
const VALID_ADDRESS_2 = '2qQusCyYK6Lv8wR2hi3ZNEEJgcTZnKYWo5kDMAZ61Aqj';
const INVALID_SHORT = 'tooshort';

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

describe('DisputeCore', () => {
	let core: DisputeCore;
	let mockRepo: Mock<ForDisputesRepo>;

	beforeEach(() => {
		mockRepo = createMock<ForDisputesRepo>();
		core = new DisputeCore(mockRepo);
	});

	describe('getDisputes', () => {
		it('debe delegar los filtros al repo', async () => {
			const filters = {
				limit: 10,
				offset: 0,
			};
			mockRepo.getDisputes.mockResolvedValue([[], 0]);

			const result = await core.getDisputes(filters as never);

			expect(mockRepo.getDisputes).toHaveBeenCalledWith(filters);
			expect(result).toEqual([[], 0]);
		});
	});

	describe('getDispute', () => {
		it('debe retornar el dispute cuando existe', async () => {
			const dispute = mockDispute();
			mockRepo.getDispute.mockResolvedValue(dispute);

			const result = await core.getDispute(VALID_ADDRESS);

			expect(mockRepo.getDispute).toHaveBeenCalledWith(VALID_ADDRESS);
			expect(result).toEqual(dispute);
		});

		it('debe lanzar BadRequestException si el disputePda no es una address valida', async () => {
			await expect(core.getDispute(INVALID_SHORT)).rejects.toThrow(BadRequestException);
			expect(mockRepo.getDispute).not.toHaveBeenCalled();
		});

		it('debe lanzar NotFoundException si el dispute no existe', async () => {
			mockRepo.getDispute.mockResolvedValue(null);

			await expect(core.getDispute(VALID_ADDRESS)).rejects.toThrow(NotFoundException);
		});
	});
});
