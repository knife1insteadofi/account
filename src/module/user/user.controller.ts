import { BalanceService } from './balance.service.js';
import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Inject,
  Param,
  Query,
  ParseUUIDPipe,
  Patch,
  Post,
} from '@nestjs/common';
import { ApiOperation, ApiTags, ApiNoContentResponse } from '@nestjs/swagger';
import { UserService } from './user.service.js';
import {
  CreateUserDto,
  UpdateUserDto,
  SignInDto,
  UserFilterDto,
} from './user.dto.js';

@ApiTags('Пользователи')
@Controller('user')
export class UserController {
  constructor(
    @Inject(UserService) private readonly service: UserService,
    @Inject(BalanceService) private readonly balances: BalanceService,
  ) {}

  @Post('balance/:id')
  @HttpCode(200)
  @ApiOperation({ summary: 'Применить зарегистрированную операцию один раз' })
  async balance(@Param('id', ParseUUIDPipe) id: string) {
    return { status: await this.balances.apply(id) };
  }

  @Post('verification')
  @HttpCode(200)
  @ApiOperation({ summary: 'Проверить логин и пароль для Auth' })
  verify(@Body() dto: SignInDto) {
    return this.service.verify(dto);
  }

  @Post()
  @ApiOperation({ summary: 'Создать пользователя' })
  create(@Body() dto: CreateUserDto) {
    return this.service.create(dto);
  }

  @Get()
  @ApiOperation({ summary: 'Получить всех пользователей' })
  findAll() {
    return this.service.findAll();
  }

  @Get('search')
  @ApiOperation({ summary: 'Поиск и постраничный вывод' })
  search(@Query() filter: UserFilterDto) {
    return this.service.search(filter);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Найти пользователя по ID' })
  findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.service.findOne(id);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Изменить данные пользователя' })
  update(@Param('id', ParseUUIDPipe) id: string, @Body() dto: UpdateUserDto) {
    return this.service.update(id, dto);
  }

  @Delete(':id')
  @HttpCode(204)
  @ApiNoContentResponse()
  @ApiOperation({ summary: 'Удалить пользователя' })
  remove(@Param('id', ParseUUIDPipe) id: string) {
    return this.service.remove(id);
  }
}
