import { ConflictException, NotFoundException } from '@nestjs/common';

import { PropertiesCore } from '@/src/propertiesService/app/propertiesCore.js';
import type { ForPropertiesRepo } from '@/src/propertiesService/ports/drivens/ForPropertiesRepo.js';
import type { StorageService } from '@/src/shared/storage/storage.port.js';
import { DiditSessionStatus } from '@/src/types/didit.types.js';
import { createMock, Mock } from '@/tests/utils/mock.js';

const HOST_A = '9fYLFVoVqwH37C3dyPi6cpeobfbQ2jtLpN5HgAYDDdkm';

const createData = {
	hostId: HOST_A,
	pda: 'pda12345678901234567890123456789012345678901234',
	title: 'Casa en la playa',
	description: 'Hermosa casa frente al mar',
	propertyType: 'casa' as const,
	countryCode: 'AR',
	city: 'Mar del Plata',
	state: 'Buenos Aires',
	address: 'Av. Peralta Ramos 1234',
	addressHint: 'Casa azul',
	latitude: -38.0055,
	longitude: -57.5426,
	maxGuest: 6,
	bedrooms: 3,
	bathrooms: 2,
	price: 150.0,
	minNights: 2,
	maxNights: 30,
	checkinTime: '14:00',
	checkoutTime: '10:00',
	houseRules: 'No fumar',
	image: {
		buffer: Buffer.from('test'),
		filename: 'test.jpg',
		mimetype: 'image/jpeg',
	},
};

const savedProperty = {
	...createData,
	id: 1,
	isActive: true,
	imageKey: 'properties/abc123.jpg',
	hashedValue: 'a'.repeat(64),
};

describe('PropertiesCore', () => {
	let core: PropertiesCore;
	let mockRepo: Mock<ForPropertiesRepo>;
	let mockStorage: Mock<StorageService>;

	beforeEach(() => {
		mockRepo = createMock<ForPropertiesRepo>();
		mockStorage = createMock<StorageService>();
		core = new PropertiesCore(mockRepo, mockStorage);
	});

	describe('createProperty', () => {
		it('debe crear una propiedad exitosamente', async () => {
			mockRepo.findOne.mockResolvedValue(null);
			mockStorage.uploadImage.mockResolvedValue('properties/abc123.jpg');
			mockRepo.save.mockResolvedValue(savedProperty);

			const result = await core.createProperty(createData);

			expect(result).toMatchObject({
				hostId: HOST_A,
				pda: createData.pda,
				title: createData.title,
				isActive: true,
				imageKey: 'properties/abc123.jpg',
			});
			expect(mockRepo.findOne).toHaveBeenCalledWith({
				pda: createData.pda,
			});
			expect(mockStorage.uploadImage).toHaveBeenCalledWith(
				createData.image,
				'properties',
			);
			expect(mockRepo.save).toHaveBeenCalled();
		});

		it('debe lanzar ConflictException si el PDA ya existe', async () => {
			mockRepo.findOne.mockResolvedValue(savedProperty);

			await expect(core.createProperty(createData)).rejects.toThrow(ConflictException);
			expect(mockStorage.uploadImage).not.toHaveBeenCalled();
			expect(mockRepo.save).not.toHaveBeenCalled();
		});

		it('debe incluir un hashedValue calculado con SHA-256', async () => {
			mockRepo.findOne.mockResolvedValue(null);
			mockStorage.uploadImage.mockResolvedValue('properties/abc123.jpg');
			mockRepo.save.mockResolvedValue(savedProperty);

			const result = await core.createProperty(createData);

			expect(result.hashedValue).toHaveLength(64);
			expect(result.hashedValue).toMatch(/^[a-f0-9]{64}$/);
		});
	});

	describe('listProperties', () => {
		it('debe delegar a repo.find y construir imageUrl para cada propiedad', async () => {
			mockRepo.find.mockResolvedValue([[savedProperty], 1]);
			mockStorage.buildPublicUrl.mockReturnValue(
				'https://mock.s3.amazonaws.com/properties/abc123.jpg',
			);

			const [properties, total] = await core.listProperties();

			expect(properties[0]).toMatchObject({
				...savedProperty,
				imageUrl: 'https://mock.s3.amazonaws.com/properties/abc123.jpg',
			});
			expect(total).toBe(1);
			expect(mockRepo.find).toHaveBeenCalledWith(undefined, undefined);
			expect(mockStorage.buildPublicUrl).toHaveBeenCalledWith('properties/abc123.jpg');
		});

		it('debe pasar limit y offset al repo', async () => {
			mockRepo.find.mockResolvedValue([[], 0]);
			mockStorage.buildPublicUrl.mockReturnValue('https://mock.example.com/img.jpg');

			await core.listProperties(5, 10);

			expect(mockRepo.find).toHaveBeenCalledWith(5, 10);
		});
	});

	describe('filterProperties', () => {
		it('debe delegar a repo.findWithFilters y construir imageUrl', async () => {
			const filters = { location: 'Mar del Plata', guests: 4 };
			mockRepo.findWithFilters.mockResolvedValue([[savedProperty], 1]);
			mockStorage.buildPublicUrl.mockReturnValue(
				'https://mock.s3.amazonaws.com/properties/abc123.jpg',
			);

			const [properties, total] = await core.filterProperties(filters, 10, 0);

			expect(properties[0]).toMatchObject({
				...savedProperty,
				imageUrl: 'https://mock.s3.amazonaws.com/properties/abc123.jpg',
			});
			expect(total).toBe(1);
			expect(mockRepo.findWithFilters).toHaveBeenCalledWith(filters, 10, 0);
			expect(mockStorage.buildPublicUrl).toHaveBeenCalledWith('properties/abc123.jpg');
		});

		it('debe pasar filtros vacíos cuando no se envían parámetros', async () => {
			mockRepo.findWithFilters.mockResolvedValue([[], 0]);
			mockStorage.buildPublicUrl.mockReturnValue('https://mock.example.com/img.jpg');

			await core.filterProperties({}, 10, 0);

			expect(mockRepo.findWithFilters).toHaveBeenCalledWith({}, 10, 0);
		});

		it('debe propagar el total del repo', async () => {
			mockRepo.findWithFilters.mockResolvedValue([[savedProperty], 42]);
			mockStorage.buildPublicUrl.mockReturnValue(
				'https://mock.s3.amazonaws.com/properties/abc123.jpg',
			);

			const [, total] = await core.filterProperties({}, 5, 10);

			expect(total).toBe(42);
		});
	});

	describe('editProperty', () => {
		it('debe editar una propiedad sin cambiar la imagen', async () => {
			const editData = { title: 'Nuevo título', price: 200.0 };
			const merged = { ...savedProperty, ...editData };

			mockRepo.findOne.mockResolvedValue(savedProperty);
			mockRepo.save.mockResolvedValue(merged);

			const result = await core.editProperty(1, editData);

			expect(result).toMatchObject({ title: 'Nuevo título', price: 200.0 });
			expect(result.imageKey).toBe(savedProperty.imageKey);
			expect(mockStorage.replaceImage).not.toHaveBeenCalled();
			expect(mockRepo.findOne).toHaveBeenCalledWith({ id: 1 });
			expect(mockRepo.save).toHaveBeenCalled();
		});

		it('debe reemplazar la imagen cuando se envía una nueva', async () => {
			const newImage = {
				buffer: Buffer.from('new'),
				filename: 'new.jpg',
				mimetype: 'image/jpeg',
			};
			const editData = { image: newImage };
			const updated = { ...savedProperty, imageKey: 'properties/new123.jpg' };

			mockRepo.findOne.mockResolvedValue(savedProperty);
			mockStorage.replaceImage.mockResolvedValue('properties/new123.jpg');
			mockRepo.save.mockResolvedValue(updated);

			const result = await core.editProperty(1, editData);

			expect(result.imageKey).toBe('properties/new123.jpg');
			expect(mockStorage.replaceImage).toHaveBeenCalledWith(
				newImage,
				'properties',
				'properties/abc123.jpg',
			);
		});

		it('debe lanzar NotFoundException si la propiedad no existe', async () => {
			mockRepo.findOne.mockResolvedValue(null);

			await expect(core.editProperty(999, { title: 'test' })).rejects.toThrow(
				NotFoundException,
			);
			expect(mockRepo.save).not.toHaveBeenCalled();
		});

		it('debe recalcular el hashedValue al editar', async () => {
			mockRepo.findOne.mockResolvedValue(savedProperty);
			mockRepo.save.mockResolvedValue({ ...savedProperty, title: 'Cambiado' });

			const result = await core.editProperty(1, { title: 'Cambiado' });

			expect(result.hashedValue).toHaveLength(64);
			expect(result.hashedValue).toMatch(/^[a-f0-9]{64}$/);
		});
	});

	describe('getProperty', () => {
		it('debe devolver la propiedad con su host e imageUrl', async () => {
			const host = {
				owner: HOST_A,
				identity: null,
				reputation: 'rep',
				userProfile: 'profile',
				deposited: 0,
				lending: 0,
				staked: 0,
				isVerified: true,
				diditSessionStatus: 'Approved' as DiditSessionStatus,
				listings: 1,
				activeStay: null,
				name: 'Juan',
				lastName: 'Perez',
				phone: '1234567890',
				address: 'Calle Falsa 123',
				country: 'AR',
				dateOfBirth: '1990-01-01',
				email: 'juan@example.com',
			};
			mockRepo.findOneWithHost.mockResolvedValue({
				...savedProperty,
				host,
			});
			mockStorage.buildPublicUrl.mockReturnValue(
				'https://mock.s3.amazonaws.com/properties/abc123.jpg',
			);

			const result = await core.getProperty(savedProperty.pda);

			expect(result).toMatchObject({
				pda: savedProperty.pda,
				title: savedProperty.title,
				host,
			});
			expect(result.imageUrl).toBe('https://mock.s3.amazonaws.com/properties/abc123.jpg');
			expect(mockRepo.findOneWithHost).toHaveBeenCalledWith({ pda: savedProperty.pda });
			expect(mockStorage.buildPublicUrl).toHaveBeenCalledWith(savedProperty.imageKey);
		});

		it('debe lanzar NotFoundException si la propiedad no existe', async () => {
			mockRepo.findOneWithHost.mockResolvedValue(null);

			await expect(core.getProperty('pda-inexistente')).rejects.toThrow(
				NotFoundException,
			);
			expect(mockStorage.buildPublicUrl).not.toHaveBeenCalled();
		});
	});
});
