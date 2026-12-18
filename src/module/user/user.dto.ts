import { PickType } from '@nestjs/swagger';
import { ApiProperty, PartialType } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsEmail, IsString, Length, Matches, MaxLength } from 'class-validator';

class ProfileDto {
  @ApiProperty({ example: 'Никита', minLength: 1, maxLength: 100 })
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @Length(1, 100)
  firstName: string;

  @ApiProperty({ example: 'Савочкин' })
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @Length(1, 100)
  lastName: string;

  @ApiProperty({ example: 'Денисович' })
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @Length(1, 100)
  middleName: string;

  @ApiProperty({ example: '+79000000001' })
  @Transform(({ value }) => {
    if (typeof value !== 'string') return value;
    return value.replace(/[\s()-]/g, '').replace(/^8(?=\d{10}$)/, '+7');
  })
  @Matches(/^\+[1-9]\d{7,14}$/, {
    message: 'Укажите телефон с кодом страны, например +79000000001',
  })
  phone: string;

  @ApiProperty({ example: 'student@example.com', format: 'email' })
  @Transform(({ value }) =>
    typeof value === 'string' ? value.trim().toLowerCase() : value,
  )
  @IsEmail()
  @MaxLength(254)
  email: string;
}

export class CreateUserDto extends ProfileDto {
  @ApiProperty({ example: 'student' })
  @Transform(({ value }) =>
    typeof value === 'string' ? value.trim().toLowerCase() : value,
  )
  @IsString()
  @Length(3, 32)
  login: string;

  @ApiProperty({
    format: 'password',
    writeOnly: true,
    minLength: 8,
    maxLength: 128,
  })
  @IsString()
  @Length(8, 128)
  password: string;
}

export class UpdateUserDto extends PartialType(ProfileDto, {
  skipNullProperties: false,
}) {}

export class SignInDto extends PickType(CreateUserDto, ['login', 'password']) {}
