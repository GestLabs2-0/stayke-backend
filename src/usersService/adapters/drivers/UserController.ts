import { Body, Controller, Get, Param, Post, Put } from '@nestjs/common';
import { CreateUserDto } from '../../app/schemas/CreateUser.js';
import { EditUserDto } from '../../app/schemas/EditUser.js';
import { ForManagingUsers } from '../../ports/drivers/ForManagingUsers.js';

@Controller('Users')
export class UserController {
	constructor(private readonly usersCore: ForManagingUsers) {}

	@Post()
	async createUser(@Body() data: CreateUserDto) {
		return await this.usersCore.createNewUser(data);
	}

	@Get()
	async getUsers() {
		return await this.usersCore.getUsers();
	}

	@Put(':owner')
	async editUser(@Param('owner') owner: string, @Body() data: EditUserDto) {
		return await this.usersCore.editUser(owner, data);
	}
}
