import {
  Column,
  DeleteDateColumn,
  Entity,
  PrimaryGeneratedColumn,
} from 'typeorm';

@Entity('users')
export class User {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ default: 0 })
  balance: number;

  @DeleteDateColumn({ type: 'timestamptz', select: false })
  deletedAt: Date;

  @Column({ unique: true })
  email: string;

  @Column({ name: 'name' })
  firstName: string;

  @Column({ type: 'varchar', nullable: true })
  lastName: string | null;

  @Column({ type: 'varchar', nullable: true })
  middleName: string | null;

  @Column({ type: 'varchar', nullable: true, unique: true })
  phone: string | null;

  // Старые записи созданы без данных для входа.
  @Column({ type: 'varchar', unique: true, nullable: true })
  login: string | null;

  @Column({ type: 'varchar', nullable: true, select: false })
  passwordHash: string | null;
}
