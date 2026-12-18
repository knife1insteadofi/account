import type { Request } from 'express';
import { Body, Controller, Get, Req, HttpCode, Post } from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiProperty,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { IsNotEmpty, IsString } from 'class-validator';
import { SignInDto } from '../user/user.dto.js';
import { AuthService } from './auth.service.js';

class RefreshDto {
  @ApiProperty({ description: 'Значение refresh без Bearer' })
  @IsString()
  @IsNotEmpty()
  refresh: string;
}

@ApiTags('Авторизация')
@ApiUnauthorizedResponse({
  description: 'Ошибка входа или недействительный токен',
})
@Controller('auth')
export class AuthController {
  constructor(private readonly service: AuthService) {}

  @Post('login')
  @HttpCode(200)
  @ApiOperation({ summary: 'Войти и получить два токена' })
  login(@Body() dto: SignInDto) {
    return this.service.login(dto);
  }

  @Post('refresh')
  @HttpCode(200)
  @ApiOperation({ summary: 'Обновить токены' })
  refresh(@Body() dto: RefreshDto) {
    return this.service.refresh(dto.refresh);
  }

  @Get('me')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Получить свой профиль по access-токену' })
  profile(@Req() request: Request) {
    return this.service.profile(request.headers.authorization);
  }
}

