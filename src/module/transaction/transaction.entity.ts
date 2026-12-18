import {
  Entity,
  PrimaryGeneratedColumn,
  CreateDateColumn,
  Column,
} from 'typeorm';
import { Kind, Status } from './transaction.dto.js';

@Entity('transactions')
export class Transaction {
  @PrimaryGeneratedColumn('uuid') id: string;
  @Column('uuid') userId: string;
  @Column({ type: 'uuid', nullable: true }) recipient?: string;
  @Column('integer') amount: number;
  @Column('varchar') transactionType: Kind;
  @Column({ type: 'varchar', default: Status.Pending }) status: Status;
  @CreateDateColumn({ type: 'timestamptz' }) createdAt: Date;
}
