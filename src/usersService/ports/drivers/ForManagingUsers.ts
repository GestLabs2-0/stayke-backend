import { UploadableFile } from '@/src/types/storage.types.js';
import { CreateUser } from '../../app/schemas/CreateUser.js';
import { EditUserDto } from '../../app/schemas/EditUser.js';
import { User } from '../../app/schemas/User.js';

export interface ForManagingUsers {
	createNewUser(data: CreateUser): Promise<User>;
	getUsers(limit?: number, offset?: number): Promise<[User[], number]>;
	editUser(owner: string, data: EditUserDto): Promise<User>;
	uploadAvatar(owner: string, file: UploadableFile): Promise<User>;
	verifyIdentity(user: User): Promise<User>;
}
