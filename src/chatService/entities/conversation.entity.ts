import { Column, Entity, JoinColumn, ManyToOne, Unique } from 'typeorm';

import { Property } from '@/src/propertiesService/entities/property.entity.js';
import { BaseEntity } from '@/src/shared/entities/base.entity.js';

@Entity('conversations')
@Unique('UQ_conversation_guest_host', ['guestId', 'hostId'])
export class Conversation extends BaseEntity {
	@Column({ type: 'varchar', length: 44, name: 'guest_id' })
	guestId!: string;

	@Column({ type: 'varchar', length: 44, name: 'host_id' })
	hostId!: string;

	@ManyToOne(() => Property, { nullable: true })
	@JoinColumn({ name: 'property_id' })
	property!: Property | null;

	@Column({ type: 'int', name: 'property_id', nullable: true })
	propertyId!: number | null;
}
