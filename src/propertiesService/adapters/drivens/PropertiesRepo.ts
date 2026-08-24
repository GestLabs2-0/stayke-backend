import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import {
	Between,
	type FindOptionsWhere,
	ILike,
	LessThanOrEqual,
	MoreThanOrEqual,
	Repository,
} from 'typeorm';

import type { Property, PropertyWithHost } from '../../app/schemas/Property.js';
import type { PropertyFilters } from '../../app/schemas/PropertyFilters.js';
import { Property as PropertyEntity } from '../../entities/property.entity.js';
import type { ForPropertiesRepo } from '../../ports/drivens/ForPropertiesRepo.js';

@Injectable()
export class PropertiesRepo implements ForPropertiesRepo {
	constructor(
		@InjectRepository(PropertyEntity)
		private readonly repo: Repository<PropertyEntity>,
	) {}

	save(property: Property): Promise<Property> {
		const entity = Object.assign(new PropertyEntity(), property);
		return this.repo.save(entity);
	}

	findOne(criteria: Partial<Property>): Promise<Property | null> {
		const where = Object.entries(criteria).map(([key, value]) => ({
			[key]: value,
		}));
		return this.repo.findOne({ where });
	}

	findOneWithHost({ pda }: { pda: string }): Promise<PropertyWithHost | null> {
		return this.repo.findOne({
			where: { pda },
			relations: ['host'],
		});
	}

	find(limit?: number, offset?: number): Promise<[Property[], number]> {
		return this.repo.findAndCount({
			take: limit ?? 10,
			skip: offset ?? 0,
		});
	}

	findWithFilters(
		filters: PropertyFilters,
		limit?: number,
		offset?: number,
	): Promise<[Property[], number]> {
		const where: FindOptionsWhere<PropertyEntity> = {};

		if (filters.isActive !== undefined) {
			where.isActive = filters.isActive;
		} else {
			where.isActive = true;
		}

		if (filters.hostId) {
			where.hostId = filters.hostId;
		}
		if (filters.location) {
			where.city = ILike(`%${filters.location}%`);
		}
		if (filters.checkIn) {
			where.checkinTime = MoreThanOrEqual(filters.checkIn);
		}
		if (filters.checkOut) {
			where.checkoutTime = LessThanOrEqual(filters.checkOut);
		}
		if (filters.guests) {
			where.maxGuest = MoreThanOrEqual(filters.guests);
		}

		if (filters.minPrice && filters.maxPrice) {
			where.price = Between(filters.minPrice, filters.maxPrice);
		} else if (filters.minPrice) {
			where.price = MoreThanOrEqual(filters.minPrice);
		} else if (filters.maxPrice) {
			where.price = LessThanOrEqual(filters.maxPrice);
		}

		if (filters.lat && filters.latEnd && filters.long && filters.longEnd) {
			where.latitude = Between(filters.lat, filters.latEnd);
			where.longitude = Between(filters.long, filters.longEnd);
		}

		return this.repo.findAndCount({
			where,
			take: limit ?? 10,
			skip: offset ?? 0,
		});
	}
}
