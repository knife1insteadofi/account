import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsUUID, IsEnum, IsOptional, IsInt, Min, Max } from 'class-validator';
import { Type } from 'class-transformer';

export enum Kind {
  Deposit = 'DEPOSIT',
  Withdraw = 'WITHDRAWAL',
  Transfer = 'TRANSFER',
}
export enum Status {
  Pending = 'INPROGRESS',
  Done = 'COMPLETED',
  Failed = 'FAILED',
}

export class OperationDto {
  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  userId: string;

  @ApiProperty({ enum: Kind })
  @IsEnum(Kind)
  transactionType: Kind;

  @ApiProperty({ example: 100, description: 'Сумма в целых рублях' })
  @IsInt()
  @Min(1)
  @Max(100000000)
  amount: number;

  @ApiPropertyOptional({ description: 'UUID получателя, только для TRANSFER' })
  @IsOptional()
  @IsUUID()
  recipient?: string;
}

export class HistoryDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID()
  userId?: string;
  @ApiPropertyOptional({ enum: Status })
  @IsOptional()
  @IsEnum(Status)
  status?: Status;
  @ApiPropertyOptional({ enum: Kind })
  @IsOptional()
  @IsEnum(Kind)
  transactionType?: Kind;
  @ApiPropertyOptional({ type: 'integer', default: 10 })
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  take = 10;
  @ApiPropertyOptional({ type: 'integer', default: 0 })
  @Type(() => Number)
  @IsInt()
  @Min(0)
  skip = 0;
}
