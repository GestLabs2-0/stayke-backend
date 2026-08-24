import { BadRequestException, NotFoundException } from '@nestjs/common';
import { address } from '@solana/kit';

import { BookingStatus } from '@GestLabs2-0/stayke-escrow';
import { BookingsController } from '@/src/bookingsService/adapters/drivers/bookings.controller.js';
import type {
	Booking,
	BookingRelations,
} from '@/src/bookingsService/app/schemas/Booking.js';
import type { ForManagingBookings } from '@/src/bookingsService/ports/drivers/ForManagingBookings.js';
import { createMock, Mock } from '@/tests/utils/mock.js';

const VALID_ADDRESS = address('GAk7zcuMHh8XkHSFdWtt4vtiJZPp8MYadiET9KmEvixi');
const VALID_ADDRESS_2 = address('2qQusCyYK6Lv8wR2hi3ZNEEJgcTZnKYWo5kDMAZ61Aqj');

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

describe('BookingsController', () => {
	let controller: BookingsController;
	let mockCore: Mock<ForManagingBookings>;

	beforeEach(() => {
		mockCore = createMock<ForManagingBookings>();
		controller = new BookingsController(mockCore);
	});

	describe('list', () => {
		it('debe llamar a core.getBookings con safeLimit y safeOffset por defecto', async () => {
			mockCore.getBookings.mockResolvedValue([[], 0]);

			await controller.list();

			expect(mockCore.getBookings).toHaveBeenCalledWith({
				host: undefined,
				guest: undefined,
				status: undefined,
				checkIn: undefined,
				checkOut: undefined,
				limit: 10,
				offset: 0,
			});
		});

		it('debe clampiar limit a 100 si excede el máximo', async () => {
			mockCore.getBookings.mockResolvedValue([[], 0]);

			await controller.list(
				undefined,
				undefined,
				undefined,
				undefined,
				undefined,
				500,
				0,
			);

			expect(mockCore.getBookings).toHaveBeenCalledWith(
				expect.objectContaining({ limit: 100 }),
			);
		});

		it('debe usar 10 como limit por defecto si es <= 0', async () => {
			mockCore.getBookings.mockResolvedValue([[], 0]);

			await controller.list(undefined, undefined, undefined, undefined, undefined, -5, 0);

			expect(mockCore.getBookings).toHaveBeenCalledWith(
				expect.objectContaining({ limit: 10 }),
			);
		});

		it('debe usar 0 como offset por defecto si es negativo', async () => {
			mockCore.getBookings.mockResolvedValue([[], 0]);

			await controller.list(
				undefined,
				undefined,
				undefined,
				undefined,
				undefined,
				10,
				-10,
			);

			expect(mockCore.getBookings).toHaveBeenCalledWith(
				expect.objectContaining({ offset: 0 }),
			);
		});

		it('debe pasar todos los filtros al core', async () => {
			mockCore.getBookings.mockResolvedValue([[], 0]);

			await controller.list(
				VALID_ADDRESS,
				VALID_ADDRESS_2,
				'Pending',
				1_717_200_000,
				1_717_800_000,
				5,
				10,
			);

			expect(mockCore.getBookings).toHaveBeenCalledWith({
				host: VALID_ADDRESS,
				guest: VALID_ADDRESS_2,
				status: BookingStatus.Pending,
				checkIn: 1_717_200_000,
				checkOut: 1_717_800_000,
				limit: 5,
				offset: 10,
			});
		});

		it('debe rechazar un estado inválido con BadRequestException', async () => {
			const promise = controller.list(undefined, undefined, 'NotAStatus');

			await expect(promise).rejects.toThrow(BadRequestException);

			expect(mockCore.getBookings).not.toHaveBeenCalled();
		});

		it('debe retornar respuesta paginada con la estructura correcta', async () => {
			const booking = mockBookingRelations();
			mockCore.getBookings.mockResolvedValue([[booking], 1]);

			const result = await controller.list(
				undefined,
				undefined,
				undefined,
				undefined,
				undefined,
				10,
				0,
			);

			expect(result).toEqual({
				data: [booking],
				message: 'Bookings retrieved successfully',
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

	describe('getBookedDates', () => {
		const FROM = '2024-05-01';
		const TO = '2024-12-31';

		it('debe delegar en core.getBookedDates con el rango del query', async () => {
			mockCore.getBookedDates.mockResolvedValue([]);

			await controller.getBookedDates({
				property: VALID_ADDRESS,
				from: FROM,
				to: TO,
			} as never);

			expect(mockCore.getBookedDates).toHaveBeenCalledWith(
				VALID_ADDRESS,
				new Date(FROM),
				new Date(TO),
			);
		});

		it('debe omitir from/to cuando no vienen en el query para usar los defaults del core', async () => {
			mockCore.getBookedDates.mockResolvedValue([]);

			await controller.getBookedDates({ property: VALID_ADDRESS } as never);

			expect(mockCore.getBookedDates).toHaveBeenCalledWith(
				VALID_ADDRESS,
				undefined,
				undefined,
			);
		});

		it('debe retornar las fechas envueltas en la respuesta estándar', async () => {
			const bookedDates = [
				{ checkIn: '2024-05-31', checkOut: '2024-06-05' },
				{ checkIn: '2024-07-01', checkOut: '2024-07-07' },
			];
			mockCore.getBookedDates.mockResolvedValue(bookedDates);

			const result = await controller.getBookedDates({
				property: VALID_ADDRESS,
			} as never);

			expect(result).toEqual({
				data: bookedDates,
				message: 'Booked dates retrieved successfully',
				status: true,
			});
		});
	});

	describe('getOne', () => {
		it('debe llamar a core.getOneBooking y retornar el booking', async () => {
			const booking = mockBooking();
			mockCore.getOneBooking.mockResolvedValue(booking);

			const result = await controller.getOne(VALID_ADDRESS);

			expect(mockCore.getOneBooking).toHaveBeenCalledWith(VALID_ADDRESS);
			expect(result).toEqual({
				data: booking,
				message: 'Booking retrieved successfully',
				status: true,
			});
		});

		it('debe propagar errores del core', async () => {
			const error = new NotFoundException('Booking not found');
			mockCore.getOneBooking.mockRejectedValue(error);

			await expect(controller.getOne(VALID_ADDRESS_2)).rejects.toThrow(NotFoundException);

			expect(mockCore.getOneBooking).toHaveBeenCalledWith(VALID_ADDRESS_2);
		});
	});
});
