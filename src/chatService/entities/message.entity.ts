import { Column, Entity, JoinColumn, ManyToOne } from 'typeorm';

import { Property } from '@/src/propertiesService/entities/property.entity.js';
import { BaseEntity } from '@/src/shared/entities/base.entity.js';
import { UsersStayke } from '@/src/usersService/entities/user.stayke.entity.js';

@Entity('messages')
export class Message extends BaseEntity {
	@ManyToOne(() => Property, { nullable: false })
	@JoinColumn({ name: 'property_id' })
	property!: Property;

	@ManyToOne(() => UsersStayke, { nullable: false })
	@JoinColumn({ name: 'guest_id', referencedColumnName: 'owner' })
	guest!: UsersStayke;

	@ManyToOne(() => UsersStayke, { nullable: false })
	@JoinColumn({ name: 'sender_id', referencedColumnName: 'owner' })
	sender!: UsersStayke;

	@Column({ type: 'text' })
	content!: string;

	@Column({ type: 'timestamp', nullable: true, name: 'read_at' })
	readAt!: Date | null;
}
