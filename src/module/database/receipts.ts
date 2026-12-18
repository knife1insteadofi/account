import { MigrationInterface, QueryRunner } from 'typeorm';

export class Receipts1797000000001 implements MigrationInterface {
  async up(q: QueryRunner) {
    await q.query(
      'CREATE TABLE balance_receipts (id uuid PRIMARY KEY REFERENCES transactions(id), status varchar NOT NULL)',
    );
  }
  async down(q: QueryRunner) {
    await q.query('DROP TABLE balance_receipts');
  }
}
