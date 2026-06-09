import { Body, Controller, Post } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';

import { UsersStaykeService } from '../api/users.stayke.service.js';
import { User_stayke } from '../entities/user.stayke.entity.js';
import { UserStaykeDto } from '../schemas/user.stayke.schema.js';

@ApiTags('Stayke Users')
@Controller('stayke-users')
export class UserStaykeController {
	constructor(private readonly usersStaykeService: UsersStaykeService) {}

	@Post('create')
	async createUser(@Body() data: UserStaykeDto): Promise<User_stayke> {
		const newUser = await this.usersStaykeService.createNewUser(data);
		return newUser;
	}
}
