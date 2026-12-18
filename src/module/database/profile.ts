import { MigrationInterface, QueryRunner } from 'typeorm';

// В ранней версии лабораторной таблица содержала только id, name и email.
export class Profile1797000000002 implements MigrationInterface {
 async up(q: QueryRunner) {
  await q.query(`ALTER TABLE users
    ADD COLUMN IF NOT EXISTS "lastName" varchar,
    ADD COLUMN IF NOT EXISTS "middleName" varchar,
    ADD COLUMN IF NOT EXISTS phone varchar UNIQUE,
    ADD COLUMN IF NOT EXISTS login varchar UNIQUE,
    ADD COLUMN IF NOT EXISTS "passwordHash" varchar`);
 }
 async down() { /* Сохраняем заполненные профили при откате. */ }
}
