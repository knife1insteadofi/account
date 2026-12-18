import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Transaction } from './transaction.entity.js';
import { Status, HistoryDto, OperationDto } from './transaction.dto.js';

@Injectable()
export class TransactionRepository {
  constructor(
    @InjectRepository(Transaction)
    private readonly repo: Repository<Transaction>,
  ) {}
  pending() {
    return this.repo.findBy({ status: Status.Pending });
  }
  finish(id: string, status: Status) {
    return this.repo.update({ id, status: Status.Pending }, { status });
  }
  create(dto: OperationDto) {
    return this.repo.save(this.repo.create(dto));
  }
  find(id: string) {
    return this.repo.findOneBy({ id });
  }
  async history({ userId, status, transactionType, take, skip }: HistoryDto) {
    const q = this.repo.createQueryBuilder('t');
    if (userId)
      q.andWhere('(t.userId = :userId OR t.recipient = :userId)', { userId });
    if (status) q.andWhere('t.status = :status', { status });
    if (transactionType)
      q.andWhere('t.transactionType = :transactionType', { transactionType });
    const [items, total] = await q
      .orderBy('t.createdAt', 'DESC')
      .addOrderBy('t.id', 'DESC')
      .take(take)
      .skip(skip)
      .getManyAndCount();
    return { items, total };
  }
}
