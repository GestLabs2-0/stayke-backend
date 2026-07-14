import {
  Body,
  Controller,
  Get,
  Inject,
  Param,
  ParseIntPipe,
  Post,
  Put,
  Query,
  UseGuards,
} from "@nestjs/common";
import {
  ApiBody,
  ApiCreatedResponse,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiQuery,
  ApiTags,
} from "@nestjs/swagger";
import { JwtAuthGuard } from "@/shared/guards/jwtAuth.guard.js";
import { ApiErrorsWithConflict } from "@/shared/swagger/decorators/apiErrorsWithConflict.decorator.js";
import { ApiErrorsWithNotFound } from "@/shared/swagger/decorators/apiErrorsWithNotFound.decorator.js";
import { apiResponse } from "../../app/schemas/apiResponse.js";
import {
  UserCreatedResponseDto,
  UserListResponseDto,
  UserUpdatedResponseDto,
} from "../../app/schemas/userSwagger.schema.js";
import type { ForManagingUsers } from "../../ports/drivers/ForManagingUsers.js";
import { FOR_MANAGING_USERS } from "../../tokens.js";
import { CreateUserDto, EditUserDto } from "./user.dtos.js";

@UseGuards(JwtAuthGuard)
@ApiTags("Users")
@Controller("Users")
export class UserController {
  constructor(
    @Inject(FOR_MANAGING_USERS) private readonly usersCore: ForManagingUsers,
  ) {}

  @Post()
  @ApiOperation({
    summary: "Create a new user",
    description:
      "Register a new user with a Solana wallet address and basic profile information.",
  })
  @ApiBody({ type: CreateUserDto })
  @ApiCreatedResponse({
    description: "User created successfully",
    type: UserCreatedResponseDto,
  })
  @ApiErrorsWithConflict()
  async createUser(@Body() data: CreateUserDto) {
    const result = await this.usersCore.createNewUser(data);
    return {
      success: true,
      data: result,
      message: "User created successfully",
    } satisfies apiResponse<typeof result>;
  }

  @Get()
  @ApiOperation({
    summary: "List all users",
    description: "Retrieve a paginated list of all registered users.",
  })
  @ApiOkResponse({
    description: "List of users",
    type: UserListResponseDto,
  })
  @ApiQuery({
    name: "limit",
    required: false,
    description: "Number of users to return (default: 10)",
    example: 10,
  })
  @ApiQuery({
    name: "offset",
    required: false,
    description: "Number of users to skip (default: 0)",
    example: 0,
  })
  async getUsers(
    @Query("limit", new ParseIntPipe({ optional: true })) limit?: number,
    @Query("offset", new ParseIntPipe({ optional: true })) offset?: number,
  ) {
    const safeLimit =
      limit !== undefined && limit > 0 ? Math.min(limit, 100) : 10;
    const safeOffset = offset !== undefined && offset >= 0 ? offset : 0;

    const result = await this.usersCore.getUsers(safeLimit, safeOffset);
    return {
      success: true,
      data: result,
      message: "Users retrieved successfully",
    } satisfies apiResponse<typeof result>;
  }

  @Put(":owner")
  @ApiOperation({
    summary: "Edit a user",
    description:
      "Update profile information for an existing user by their Solana wallet address.",
  })
  @ApiParam({
    name: "owner",
    description: "Solana wallet address of the user",
    example: "5kUeXqPYRvFJ1iTNxpCjL...",
  })
  @ApiBody({ type: EditUserDto })
  @ApiOkResponse({
    description: "User updated successfully",
    type: UserUpdatedResponseDto,
  })
  @ApiErrorsWithNotFound()
  @ApiErrorsWithConflict()
  async editUser(@Param("owner") owner: string, @Body() data: EditUserDto) {
    const result = await this.usersCore.editUser(owner, data);
    return {
      success: true,
      data: result,
      message: "User updated successfully",
    } satisfies apiResponse<typeof result>;
  }
}
