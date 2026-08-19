import { BadRequestException, NotFoundException } from '@nestjs/common';

import { BookingStatus } from '@GestLabs2-0/stayke-escrow';
import { BookingsCore } from '@/src/bookingsService/app/bookingsCore.js';
import type { Booking } from '@/src/bookingsService/app/schemas/Booking.js';
import type { ForBookingsRepo } from '@/src/bookingsService/ports/drivens/ForBookingsRepo.js';
import { createMock, Mock } from '@/tests/utils/mock.js';

const VALID_ADDRESS = 'GAk7zcuMHh8XkHSFdWtt4vtiJZPp8MYadiET9KmEvixi';
const VALID_ADDRESS_2 = '2qQusCyYK6Lv8wR2hi3ZNEEJgcTZnKYWo5kDMAZ61Aqj';
const INVALID_SHORT = 'tooshort';

const mockBooking = (overrides: Partial<Booking> = {}): Booking => ({
	idPda: VALID_ADDRESS,
	property: VALID_ADDRESS_2,
	guest: VALID_ADDRESS,
	host: VALID_ADDRESS_2,
	escrow: VALID_ADDRESS,
	totalPrice: 100_000_000,
	checkIn: 1_717_200_000,
	checkOut: 1_717_800_000,
	status: BookingStatus.Pending,
	resellable: false,
	guestReviewed: false,
	hostReviewed: false,
	...overrides,
});

describe('BookingsCore', () => {
	let core: BookingsCore;
	let mockRepo: Mock<ForBookingsRepo>;

	beforeEach(() => {
		mockRepo = createMock<ForBookingsRepo>();
		core = new BookingsCore(mockRepo);
	});

	describe('getBookings', () => {
		it('debe retornar bookings y total desde el repo', async () => {
			const booking = mockBooking();
			mockRepo.findBookings.mockResolvedValue([[booking], 1]);

			const [bookings, total] = await core.getBookings({});

			expect(bookings).toEqual([booking]);
			expect(total).toBe(1);
			expect(mockRepo.findBookings).toHaveBeenCalledWith({});
		});

		it('debe pasar todos los filtros al repo', async () => {
			mockRepo.findBookings.mockResolvedValue([[], 0]);

			const filter = {
				host: VALID_ADDRESS,
				guest: VALID_ADDRESS_2,
				status: BookingStatus.Pending,
				checkIn: 1_717_200_000,
				checkOut: 1_717_800_000,
				limit: 5,
				offset: 10,
			};

			await core.getBookings(filter);

			expect(mockRepo.findBookings).toHaveBeenCalledWith(filter);
		});

		it('debe validar la address del host cuando se provee', async () => {
			mockRepo.findBookings.mockResolvedValue([[], 0]);

			await core.getBookings({ host: VALID_ADDRESS });

			expect(mockRepo.findBookings).toHaveBeenCalled();
		});

		it('debe lanzar BadRequestException si la address del host es inválida', () => {
			expect(() => core.getBookings({ host: INVALID_SHORT })).toThrow(
				BadRequestException,
			);

			expect(mockRepo.findBookings).not.toHaveBeenCalled();
		});

		it('debe validar la address del guest cuando se provee', async () => {
			mockRepo.findBookings.mockResolvedValue([[], 0]);

			await core.getBookings({ guest: VALID_ADDRESS });

			expect(mockRepo.findBookings).toHaveBeenCalled();
		});

		it('debe lanzar BadRequestException si la address del guest es inválida', () => {
			expect(() => core.getBookings({ guest: INVALID_SHORT })).toThrow(
				BadRequestException,
			);

			expect(mockRepo.findBookings).not.toHaveBeenCalled();
		});
	});

	describe('getOneBooking', () => {
		it('debe retornar el booking cuando existe', async () => {
			const booking = mockBooking();
			mockRepo.findOne.mockResolvedValue(booking);

			const result = await core.getOneBooking(VALID_ADDRESS);

			expect(result).toEqual(booking);
			expect(mockRepo.findOne).toHaveBeenCalledWith(VALID_ADDRESS);
		});

		it('debe lanzar NotFoundException si el booking no existe', async () => {
			mockRepo.findOne.mockResolvedValue(null);

			await expect(core.getOneBooking(VALID_ADDRESS_2)).rejects.toThrow(
				NotFoundException,
			);

			expect(mockRepo.findOne).toHaveBeenCalledWith(VALID_ADDRESS_2);
		});

		it('debe lanzar BadRequestException si idPda es inválido', async () => {
			await expect(core.getOneBooking(INVALID_SHORT)).rejects.toThrow(
				BadRequestException,
			);

			expect(mockRepo.findOne).not.toHaveBeenCalled();
		});
	});
});
