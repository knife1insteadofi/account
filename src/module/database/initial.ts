import { MigrationInterface, QueryRunner } from 'typeorm';

export class InitialSchema1797000000000 implements MigrationInterface {
  async up(q: QueryRunner) {
    await q.query(`
     CREATE TABLE IF NOT EXISTS users (
       id uuid PRIMARY KEY DEFAULT gen_random_uuid(), email varchar NOT NULL UNIQUE,
       name varchar NOT NULL, "lastName" varchar, "middleName" varchar,
       phone varchar UNIQUE, login varchar UNIQUE, "passwordHash" varchar
     );
     ALTER TABLE users ADD COLUMN IF NOT EXISTS balance integer NOT NULL DEFAULT 0 CHECK(balance >= 0);
     ALTER TABLE users ADD COLUMN IF NOT EXISTS "deletedAt" timestamptz;
     CREATE TABLE transactions (
       id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
       "userId" uuid NOT NULL, recipient uuid, amount integer NOT NULL CHECK(amount>0),
       "transactionType" varchar NOT NULL, status varchar NOT NULL DEFAULT 'INPROGRESS',
       "createdAt" timestamptz NOT NULL DEFAULT now()
     );
     CREATE INDEX personal_history ON transactions ("userId","createdAt");
   `);
  }
  async down(q: QueryRunner) {
    await q.query('DROP TABLE transactions');
    await q.query(
      'ALTER TABLE users DROP COLUMN balance, DROP COLUMN "deletedAt"',
    );
  }
}
