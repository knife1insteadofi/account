import {
  BadRequestException,
  Injectable,
  NotFoundException,
  ServiceUnavailableException,
} from '@nestjs/common';
import { TransactionRepository } from './transaction.repository.js';
import { Kind, OperationDto, HistoryDto } from './transaction.dto.js';

@Injectable()
export class TransactionService {
  constructor(private readonly repo: TransactionRepository) {}

  async create(dto: OperationDto) {
    if (dto.transactionType === Kind.Transfer) {
      if (!dto.recipient || dto.recipient === dto.userId)
        throw new BadRequestException('Укажите другого получателя');
    } else if (dto.recipient)
      throw new BadRequestException('Получатель нужен только для перевода');
    const op = await this.repo.create(dto);
    const account = process.env.ACCOUNT_URL ?? 'http://127.0.0.1:3000';
    const response = await fetch(account + '/user/balance/' + op.id, {
      method: 'POST',
      signal: AbortSignal.timeout(5000),
    }).catch(() => null);
    if (!response?.ok)
      throw new ServiceUnavailableException({
        message: 'Account недоступен',
        id: op.id,
      });
    return this.find(op.id);
  }
  async find(id: string) {
    const row = await this.repo.find(id);
    if (!row) throw new NotFoundException('Операция не найдена');
    return row;
  }
  history(filter: HistoryDto) {
    return this.repo.history(filter);
  }
}
