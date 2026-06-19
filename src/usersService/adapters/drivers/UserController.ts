import { Body, Controller, Get, Inject, Param, Post, Put } from '@nestjs/common';
import type { ForManagingUsers } from '../../ports/drivers/ForManagingUsers.js';
import { FOR_MANAGING_USERS } from '../../tokens.js';
import { CreateUserDto, EditUserDto } from './user.dtos.js';

@Controller('Users')
export class UserController {
	constructor(@Inject(FOR_MANAGING_USERS) private readonly usersCore: ForManagingUsers) {}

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
