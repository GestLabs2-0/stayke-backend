import { Column, Entity, JoinColumn, ManyToOne, Unique } from 'typeorm';

import { Property } from '@/src/propertiesService/entities/property.entity.js';
import { BaseEntity } from '@/src/shared/entities/base.entity.js';
import { UsersStayke } from '@/src/usersService/entities/user.entity.js';

@Entity('conversations')
@Unique('UQ_conversation_guest_host', ['guestId', 'hostId'])
export class Conversation extends BaseEntity {
	@ManyToOne(() => UsersStayke, { nullable: false })
	@JoinColumn({ name: 'guest_id', referencedColumnName: 'owner' })
	guest!: UsersStayke;

	@Column({ type: 'varchar', length: 44, name: 'guest_id' })
	guestId!: string;

	@ManyToOne(() => UsersStayke, { nullable: false })
	@JoinColumn({ name: 'host_id', referencedColumnName: 'owner' })
	host!: UsersStayke;

	@Column({ type: 'varchar', length: 44, name: 'host_id' })
	hostId!: string;

	@ManyToOne(() => Property, { nullable: true })
	@JoinColumn({ name: 'property_id' })
	property!: Property | null;

	@Column({ type: 'int', name: 'property_id', nullable: true })
	propertyId!: number | null;
}
