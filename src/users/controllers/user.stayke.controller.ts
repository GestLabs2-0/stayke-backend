import { Body, Controller, Get, Param, Post, Put } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';

import { UsersStaykeService } from '../api/users.stayke.service.js';
import { User_stayke } from '../entities/user.stayke.entity.js';
import { UserStaykeDto } from '../schemas/user.stayke.schema.js';
import { userUpdateDto } from '../schemas/user.update.schema.js';

@ApiTags('Stayke Users')
@Controller('stayke-users')
export class UserStaykeController {
	constructor(private readonly usersStaykeService: UsersStaykeService) {}

	@Get('users')
	async getUsers(): Promise<User_stayke[]> {
		const users = await this.usersStaykeService.getUsers();
		return users;
	}

	@Post('create')
	async createUser(@Body() data: UserStaykeDto): Promise<User_stayke> {
		const newUser = await this.usersStaykeService.createNewUser(data);
		return newUser;
	}

	@Put('edit/:owner')
	async updateUser(@Param('owner') owner: string, @Body() data: userUpdateDto) {
		const editUser = await this.usersStaykeService.editUser(owner, data);
		return editUser;
	}
}
