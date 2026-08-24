import { address } from '@solana/kit';

import { BookingStatus } from '@GestLabs2-0/stayke-escrow';
import { BookingsRepo } from '@/src/bookingsService/adapters/drivens/BookingsRepo.js';
import { BookingStatusSyncWorker } from '@/src/bookingsService/workers/BookingStatusSync.worker.js';
import { LoggerService } from '@/src/shared/logger/logger.service.js';
import { SolanaService } from '@/src/shared/solana/solana.service.js';
import { createMock, type Mock } from '@/tests/utils/mock.js';

const VALID_BOOKING_ADDRESS = address('GAk7zcuMHh8XkHSFdWtt4vtiJZPp8MYadiET9KmEvixi');

describe('BookingStatusSyncWorker', () => {
	let worker: BookingStatusSyncWorker;
	let mockSolana: Mock<SolanaService>;
	let mockRepo: Mock<BookingsRepo>;
	let mockLoggerService: Mock<LoggerService>;
	let mockLogger: {
		log: ReturnType<typeof vi.fn>;
		error: ReturnType<typeof vi.fn>;
		warn: ReturnType<typeof vi.fn>;
		debug: ReturnType<typeof vi.fn>;
	};

	beforeEach(() => {
		vi.clearAllMocks();

		mockSolana = createMock<SolanaService>();
		mockRepo = createMock<BookingsRepo>();
		mockLogger = {
			log: vi.fn(),
			error: vi.fn(),
			warn: vi.fn(),
			debug: vi.fn(),
		};
		mockLoggerService = createMock<LoggerService>();
		mockLoggerService.createLogger.mockReturnValue(mockLogger as never);
	});

	it('debe iniciar el worker en onModuleInit y abortar en onModuleDestroy', () => {
		mockSolana.subscribeToBookingStatusEvents.mockReturnValue(
			(async function* () {
				// no-op
			})() as never,
		);

		worker = new BookingStatusSyncWorker(mockSolana, mockRepo, mockLoggerService);

		worker.onModuleInit();
		expect(mockLogger.log).toHaveBeenCalledWith('Starting booking status sync worker');
		expect(mockSolana.subscribeToBookingStatusEvents).toHaveBeenCalled();

		worker.onModuleDestroy();
		expect(mockLogger.log).toHaveBeenCalledWith('Stopping booking status sync worker');
	});

	it('debe procesar eventos y actualizar el status del booking en el repo', async () => {
		function* mockEvents() {
			yield {
				booking: VALID_BOOKING_ADDRESS,
				status: BookingStatus.Completed,
			};
		}

		mockSolana.subscribeToBookingStatusEvents.mockReturnValue(mockEvents() as never);
		mockRepo.updateStatus.mockResolvedValue(undefined);

		worker = new BookingStatusSyncWorker(mockSolana, mockRepo, mockLoggerService);

		// Llamar a onModuleInit para disparar el loop
		worker.onModuleInit();

		// Esperar microtasks para que el loop procese el generator
		await new Promise(resolve => setTimeout(resolve, 10));

		expect(mockRepo.updateStatus).toHaveBeenCalledWith(
			VALID_BOOKING_ADDRESS,
			BookingStatus.Completed,
		);
		expect(mockLogger.debug).toHaveBeenCalledWith(
			`Updated status for booking ${VALID_BOOKING_ADDRESS} to ${BookingStatus.Completed}`,
		);
	});

	it('debe capturar y loguear error si falla repo.updateStatus sin romper el loop', async () => {
		function* mockEvents() {
			yield {
				booking: VALID_BOOKING_ADDRESS,
				status: BookingStatus.Cancelled,
			};
			yield {
				booking: VALID_BOOKING_ADDRESS,
				status: BookingStatus.Disputed,
			};
		}

		mockSolana.subscribeToBookingStatusEvents.mockReturnValue(mockEvents() as never);
		mockRepo.updateStatus
			.mockRejectedValueOnce(new Error('DB connection lost'))
			.mockResolvedValueOnce(undefined);

		worker = new BookingStatusSyncWorker(mockSolana, mockRepo, mockLoggerService);

		worker.onModuleInit();

		await new Promise(resolve => setTimeout(resolve, 10));

		expect(mockRepo.updateStatus).toHaveBeenCalledTimes(2);
		expect(mockLogger.error).toHaveBeenCalledWith(
			`Failed to update status for booking ${VALID_BOOKING_ADDRESS}: DB connection lost`,
		);
		expect(mockLogger.debug).toHaveBeenCalledWith(
			`Updated status for booking ${VALID_BOOKING_ADDRESS} to ${BookingStatus.Disputed}`,
		);
	});

	it('debe manejar abort graceful cuando se destruye el módulo', async () => {
		let capturedSignal: AbortSignal | undefined;
		async function* mockEvents() {
			await new Promise((_, reject) => {
				capturedSignal?.addEventListener('abort', () => {
					const error = new Error('Aborted');
					error.name = 'AbortError';
					reject(error);
				});
			});
			yield {
				booking: VALID_BOOKING_ADDRESS,
				status: BookingStatus.Active,
			};
		}

		mockSolana.subscribeToBookingStatusEvents.mockImplementation(signal => {
			capturedSignal = signal;
			return mockEvents() as never;
		});

		worker = new BookingStatusSyncWorker(mockSolana, mockRepo, mockLoggerService);

		worker.onModuleInit();
		worker.onModuleDestroy();

		await new Promise(resolve => setTimeout(resolve, 10));

		expect(mockLogger.log).toHaveBeenCalledWith('Booking status sync worker aborted');
	});

	it('debe loguear crash si el stream falla inesperadamente', async () => {
		const mockEvents = {
			[Symbol.asyncIterator]() {
				return {
					next() {
						return Promise.reject(new Error('RPC stream crashed'));
					},
				};
			},
		};

		mockSolana.subscribeToBookingStatusEvents.mockReturnValue(mockEvents as never);

		worker = new BookingStatusSyncWorker(mockSolana, mockRepo, mockLoggerService);

		worker.onModuleInit();

		await new Promise(resolve => setTimeout(resolve, 10));

		expect(mockLogger.error).toHaveBeenCalledWith(
			'Booking status sync worker crashed: RPC stream crashed',
		);
	});
});
