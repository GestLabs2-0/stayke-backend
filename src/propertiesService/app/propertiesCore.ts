import { createHash } from 'node:crypto';

import { ConflictException, NotFoundException } from '@nestjs/common';

import type { StorageService } from '@/src/shared/storage/storage.port.js';
import type { ForPropertiesRepo } from '../ports/drivens/ForPropertiesRepo.js';
import type { ForManagingProperties } from '../ports/drivers/ForManagingProperties.js';
import type { CreatePropertyDto } from './schemas/CreateProperty.js';
import type { EditPropertyDto } from './schemas/EditProperty.js';
import type { Property } from './schemas/Property.js';
import type { PropertyFilters } from './schemas/PropertyFilters.js';

export class PropertiesCore implements ForManagingProperties {
	constructor(
		private readonly repo: ForPropertiesRepo,
		private readonly storage: StorageService,
	) {}

	async createProperty(data: CreatePropertyDto): Promise<Property> {
		const existing = await this.repo.findOne({
			propertyPda: data.propertyPda,
		});

		if (existing) {
			throw new ConflictException(`Property with PDA ${data.propertyPda} already exists`);
		}

		const { image, ...rest } = data;
		const imageKey = await this.storage.uploadImage(image, 'properties');
		const hashedValue = this.hash({ ...rest, imageKey } as Property);

		const property: Property = {
			...rest,
			imageKey,
			hashedValue,
			isActive: true,
		};

		return this.repo.save(property);
	}

	async listProperties(
		limit?: number,
		offset?: number,
	): Promise<[Array<Property & { imageUrl: string }>, number]> {
		const [properties, total] = await this.repo.find(limit, offset);
		return [
			properties.map(p => ({
				...p,
				imageUrl: this.storage.buildPublicUrl(p.imageKey),
			})),
			total,
		];
	}

	async filterProperties(
		filters: PropertyFilters,
		limit?: number,
		offset?: number,
	): Promise<[Array<Property & { imageUrl: string }>, number]> {
		const [properties, total] = await this.repo.findWithFilters(filters, limit, offset);
		return [
			properties.map(p => ({
				...p,
				imageUrl: this.storage.buildPublicUrl(p.imageKey),
			})),
			total,
		];
	}

	async editProperty(id: number, data: EditPropertyDto): Promise<Property> {
		const existing = await this.repo.findOne({ id });

		if (!existing) {
			throw new NotFoundException(`Property with id ${id} not found`);
		}

		const { image, ...rest } = data;

		let imageKey = existing.imageKey;
		if (image) {
			imageKey = await this.storage.replaceImage(image, 'properties', existing.imageKey);
		}

		const merged = { ...existing, ...rest, imageKey };
		const hashedValue = this.hash(merged);

		return this.repo.save({ ...merged, hashedValue });
	}

	async getProperty(id: number): Promise<Property & { imageUrl: string }> {
		const property = await this.repo.findOne({ id });

		if (!property) {
			throw new NotFoundException(`Property with id ${id} not found`);
		}

		return {
			...property,
			imageUrl: this.storage.buildPublicUrl(property.imageKey),
		};
	}

	private hash(data: Property): string {
		const { hostId: _, id: __, hashedValue: ___, isActive: ____, ...payload } = data;
		const canonical = JSON.stringify(payload, Object.keys(payload).sort());
		return createHash('sha256').update(canonical).digest('hex');
	}
}
