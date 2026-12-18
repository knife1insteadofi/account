import { Events } from '../../events.js';
import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { DatabaseModule } from '../database/database.module.js';
import { Transaction } from './transaction.entity.js';
import { TransactionController } from './transaction.controller.js';
import { TransactionService } from './transaction.service.js';
import { TransactionRepository } from './transaction.repository.js';
@Module({
  imports: [DatabaseModule, TypeOrmModule.forFeature([Transaction])],
  controllers: [TransactionController],
  providers: [Events, TransactionService, TransactionRepository],
})
export class TransactionModule {}
