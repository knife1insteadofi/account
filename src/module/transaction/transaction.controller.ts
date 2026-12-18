import {
  Body,
  Controller,
  Get,
  Post,
  Param,
  Query,
  ParseUUIDPipe,
} from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { OperationDto, HistoryDto } from './transaction.dto.js';
import { TransactionService } from './transaction.service.js';
@ApiTags('Операции')
@Controller('transaction')
export class TransactionController {
  constructor(private readonly service: TransactionService) {}
  @Post()
  @ApiOperation({ summary: 'Пополнить, снять или перевести учебные средства' })
  create(@Body() dto: OperationDto) {
    return this.service.create(dto);
  }
  @Get()
  @ApiOperation({ summary: 'История операций' })
  history(@Query() filter: HistoryDto) {
    return this.service.history(filter);
  }
  @Get(':id')
  @ApiOperation({ summary: 'Статус операции' })
  find(@Param('id', ParseUUIDPipe) id: string) {
    return this.service.find(id);
  }
}
