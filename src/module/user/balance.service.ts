import { Events, saved, changed } from '../../events.js';
import { Inject } from '@nestjs/common';
import { Injectable } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { Kind, Status } from '../transaction/transaction.dto.js';
import { Transaction } from '../transaction/transaction.entity.js';
import { User } from './user.entity.js';

@Injectable()
export class BalanceService {
  constructor(
    @Inject(DataSource) private readonly db: DataSource,
    @Inject(Events) private readonly events: Events,
  ) {}

  async onModuleInit() {
    await this.events.listen('account', saved, async ({ id }) => {
      const status = await this.apply(id, true);
      await this.events.send(changed, id, status);
    });
  }

  apply(id: string, asyncMode = false) {
    return this.db.transaction(async (manager) => {
      // Повторная доставка сообщения не должна менять баланс второй раз.
      const operation = await manager.findOneOrFail(Transaction, {
        where: { id },
        lock: { mode: 'pessimistic_write' },
      });
      if (operation.status !== Status.Pending) return operation.status;
      const [receipt] = await manager.query(
        'SELECT status FROM balance_receipts WHERE id=$1',
        [id],
      );
      if (receipt) return receipt.status as Status;
      const { userId, recipient, amount, transactionType } = operation;
      const ids = recipient ? [userId, recipient] : [userId];
      // Одинаковый порядок блокировки при встречных переводах.
      const users = await manager
        .createQueryBuilder(User, 'u')
        .where('u.id IN (:...ids)', { ids })
        .orderBy('u.id')
        .setLock('pessimistic_write')
        .getMany();
      const sender = users.find((u) => u.id === userId);
      const target = users.find((u) => u.id === recipient);
      const transfer = transactionType === Kind.Transfer;
      const delta = transactionType === Kind.Deposit ? amount : -amount;
      if (
        !sender ||
        sender.balance + delta < 0 ||
        sender.balance + delta > 2147483647 ||
        (transfer &&
          (!target ||
            target === sender ||
            target.balance + amount > 2147483647))
      ) {
        operation.status = Status.Failed;
      } else {
        await manager.increment(User, { id: userId }, 'balance', delta);
        if (transfer && target)
          await manager.increment(User, { id: target.id }, 'balance', amount);
        operation.status = Status.Done;
      }
      await manager.query(
        'INSERT INTO balance_receipts (id,status) VALUES ($1,$2)',
        [id, operation.status],
      );
      if (!asyncMode) await manager.save(operation);
      return operation.status;
    });
  }
}
