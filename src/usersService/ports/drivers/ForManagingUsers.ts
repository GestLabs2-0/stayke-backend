import { CreateUserDto } from '../../app/schemas/CreateUser.js';
import { EditUserDto } from '../../app/schemas/EditUser.js';
import { User } from '../../app/schemas/User.js';

export interface ForManagingUsers {
	createNewUser(data: CreateUserDto): Promise<User | null>;
	getUsers(limit?: number, offset?: number): Promise<User[]>;
	editUser(owner: string, data: EditUserDto): Promise<User | null>;
}
