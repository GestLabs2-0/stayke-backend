import { BadRequestException, NotFoundException } from '@nestjs/common';
import { address } from '@solana/kit';

import { BookingStatus } from '@GestLabs2-0/stayke-escrow';
import { BookingsCore } from '@/src/bookingsService/app/bookingsCore.js';
import type {
	Booking,
	BookingRelations,
} from '@/src/bookingsService/app/schemas/Booking.js';
import type { ForBookingsRepo } from '@/src/bookingsService/ports/drivens/ForBookingsRepo.js';
import { createMock, Mock } from '@/tests/utils/mock.js';

const VALID_ADDRESS = address('GAk7zcuMHh8XkHSFdWtt4vtiJZPp8MYadiET9KmEvixi');
const VALID_ADDRESS_2 = address('2qQusCyYK6Lv8wR2hi3ZNEEJgcTZnKYWo5kDMAZ61Aqj');
const INVALID_SHORT = 'tooshort';

const mockBooking = (overrides: Partial<Booking> = {}): Booking => ({
	idPda: VALID_ADDRESS,
	property_pda: VALID_ADDRESS_2,
	guest_profile_pda: VALID_ADDRESS,
	host_profile_pda: VALID_ADDRESS_2,
	escrow: VALID_ADDRESS,
	totalPrice: 100_000_000,
	checkIn: 1_717_200_000,
	checkOut: 1_717_800_000,
	status: BookingStatus.Pending,
	resellable: false,
	...overrides,
});

const mockBookingRelations = (
	overrides: Partial<BookingRelations> = {},
): BookingRelations => ({
	idPda: VALID_ADDRESS,
	property: {
		title: 'Casa en la playa',
		price: 150,
		pda: VALID_ADDRESS_2,
		imageKey: 'properties/abc.jpg',
		address: 'Av. Peralta Ramos 1234',
		city: 'Mar del Plata',
		countryCode: 'AR',
	},
	guest: {
		name: 'Ana',
		lastName: 'Gómez',
		userProfile: VALID_ADDRESS,
		reputation: VALID_ADDRESS,
		deposited: 0,
	},
	host: {
		name: 'Luis',
		lastName: 'Perez',
		userProfile: VALID_ADDRESS_2,
		reputation: VALID_ADDRESS_2,
		deposited: 0,
	},
	escrow: VALID_ADDRESS,
	totalPrice: 100_000_000,
	checkIn: 1_717_200_000,
	checkOut: 1_717_800_000,
	status: BookingStatus.Pending,
	resellable: false,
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
			const booking = mockBookingRelations();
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

		it('debe validar la address del guest cuando se provee', async () => {
			mockRepo.findBookings.mockResolvedValue([[], 0]);

			await core.getBookings({ guest: VALID_ADDRESS });

			expect(mockRepo.findBookings).toHaveBeenCalled();
		});
	});

	describe('getBookedDates', () => {
		const PROPERTY = VALID_ADDRESS;

		it('debe delegar en repo.findBookedDates con el rango por defecto de 6 meses', async () => {
			mockRepo.findBookedDates.mockResolvedValue([]);

			await core.getBookedDates(PROPERTY);

			const [filter] = mockRepo.findBookedDates.mock.calls[0];
			expect(filter.property).toBe(PROPERTY);

			const now = Date.now();
			expect(filter.from.getTime()).toBeGreaterThanOrEqual(now - 5000);

			const expectedEnd = new Date(filter.from);
			expectedEnd.setUTCMonth(expectedEnd.getUTCMonth() + 6);
			expect(filter.to.getTime()).toBe(expectedEnd.getTime());
		});

		it('debe pasar el rango explícito al repo', async () => {
			mockRepo.findBookedDates.mockResolvedValue([]);
			const from = new Date('2024-05-01');
			const to = new Date('2024-12-31');

			await core.getBookedDates(PROPERTY, from, to);

			expect(mockRepo.findBookedDates).toHaveBeenCalledWith({
				property: PROPERTY,
				from,
				to,
			});
		});

		it('debe usar from + 6 meses como to cuando solo se provee from', async () => {
			mockRepo.findBookedDates.mockResolvedValue([]);
			const from = new Date('2024-05-01');

			await core.getBookedDates(PROPERTY, from);

			const expectedTo = new Date(from);
			expectedTo.setUTCMonth(expectedTo.getUTCMonth() + 6);
			expect(mockRepo.findBookedDates).toHaveBeenCalledWith({
				property: PROPERTY,
				from,
				to: expectedTo,
			});
		});

		it('debe lanzar BadRequestException si la property es inválida', () => {
			expect(() => core.getBookedDates(INVALID_SHORT)).toThrow(BadRequestException);

			expect(mockRepo.findBookedDates).not.toHaveBeenCalled();
		});

		it('debe lanzar BadRequestException si to no es posterior a from', () => {
			expect(() =>
				core.getBookedDates(PROPERTY, new Date('2024-12-31'), new Date('2024-05-01')),
			).toThrow(BadRequestException);

			expect(mockRepo.findBookedDates).not.toHaveBeenCalled();
		});

		it('debe retornar las fechas ocupadas del repo', async () => {
			const bookedDates = [{ checkIn: '2024-05-31', checkOut: '2024-06-05' }];
			mockRepo.findBookedDates.mockResolvedValue(bookedDates);

			const result = await core.getBookedDates(PROPERTY);

			expect(result).toEqual(bookedDates);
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
