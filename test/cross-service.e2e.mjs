import { strict as assert } from 'node:assert';
import { randomUUID } from 'node:crypto';
import { setTimeout as wait } from 'node:timers/promises';
import { test } from 'node:test';
import { Redis } from 'ioredis';

process.loadEnvFile(process.env.E2E_ENV_FILE || 'docker/.env.e2e');
const port = Number(process.env.E2E_BASE_PORT || 13000);
const account = 'http://127.0.0.1:' + port + '/user';
const auth = 'http://127.0.0.1:' + (port + 1) + '/auth';
const tx = 'http://127.0.0.1:' + (port + 2) + '/transaction';

async function call(url, body, code = 200, headers = {}, method = body ? 'POST' : 'GET') {
  const response = await fetch(url, {
    method,
    headers: { 'Content-Type': 'application/json', ...headers },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(15000),
  });
  assert.equal(response.status, code, method + ' ' + url + ' HTTP ' + response.status);
  if (code !== 204) return response.json();
}

const seed = String(Date.now()).slice(-9);
const password = randomUUID();
function user(n) {
  return {
    firstName: 'Test',
    lastName: 'Lab',
    middleName: 'Demo',
    phone: '+79' + seed + n,
    login: 'lab' + seed + n,
    email: seed + n + '@example.com',
    password,
  };
}

async function operation(userId, transactionType, amount, recipient) {
  const op = await call(tx, { userId, amount, transactionType, recipient }, 201);
  assert.equal(op.status, 'INPROGRESS', 'Kafka transaction must start asynchronously');
  for (let i = 0; i < 60; i++) {
    const row = await call(tx + '/' + op.id);
    if (row.status !== 'INPROGRESS') return row;
    await wait(500);
  }
  throw Error('Transaction timeout ' + op.id);
}

test('Account, Auth, Redis, Kafka and Transaction E2E', { timeout: 240000 }, async (t) => {
  const redis = new Redis({
    host: '127.0.0.1',
    port: Number(process.env.E2E_REDIS_PORT || 16381),
    password: process.env.REDIS_PASSWORD,
    maxRetriesPerRequest: 1,
    lazyConnect: true,
  });
  t.after(() => redis.disconnect());

  const a = await call(account, user(1), 201);
  const b = await call(account, user(2), 201);
  assert.notEqual(a.id, b.id);
  assert.equal(a.balance, 0);
  assert(!('passwordHash' in a) && !('password' in a));
  await call(account, user(1), 409);
  await call(account, { ...user(3), email: 'bad' }, 400);
  const list = await call(account + '/search?login=' + a.login + '&limit=1');
  assert.equal(list.total, 1);
  assert.equal(list.items[0].id, a.id);
  const updated = await call(account + '/' + a.id, { firstName: 'Updated' }, 200, {}, 'PATCH');
  assert.equal(updated.firstName, 'Updated');
  assert.equal((await call(account + '/' + a.id)).firstName, 'Updated');
  t.diagnostic('PASS: user creation, validation, uniqueness, search and update');

  const tokens = await call(auth + '/login', { login: a.login, password });
  const key = 'user:' + a.login;
  assert.equal(await redis.get(key), a.id);
  const ttl = await redis.ttl(key);
  assert(ttl > 0 && ttl <= 900);
  await call(auth + '/me', undefined, 401);
  const profile = await call(auth + '/me', undefined, 200, {
    Authorization: 'Bearer ' + tokens.access,
  });
  assert.equal(profile.id, a.id);
  assert.equal(profile.firstName, 'Updated');
  assert(!('passwordHash' in profile));
  const fresh = await call(auth + '/refresh', { refresh: tokens.refresh });
  assert.notEqual(fresh.access, tokens.access);
  await call(auth + '/me', undefined, 200, { Authorization: 'Bearer ' + fresh.access });
  await call(auth + '/login', { login: a.login, password: 'wrong-password' }, 401);
  t.diagnostic('PASS: login, profile, refresh, invalid login and Redis key/TTL');

  await call(tx, { userId: a.id, transactionType: 'DEPOSIT', amount: -100 }, 400);
  await call(tx, { userId: a.id, transactionType: 'TRANSFER', recipient: a.id, amount: 10 }, 400);
  const deposit = await operation(a.id, 'DEPOSIT', 100);
  assert.equal(deposit.status, 'COMPLETED');
  await call(account + '/balance/' + deposit.id, {});
  assert.equal((await call(account + '/' + a.id)).balance, 100);
  t.diagnostic('PASS: deposit 100 and duplicate delivery without double credit');

  assert.equal((await operation(a.id, 'TRANSFER', 30, b.id)).status, 'COMPLETED');
  assert.equal((await call(account + '/' + a.id)).balance, 70);
  assert.equal((await call(account + '/' + b.id)).balance, 30);
  assert.equal((await operation(a.id, 'TRANSFER', 80, b.id)).status, 'FAILED');
  const pair = await Promise.all([
    operation(a.id, 'WITHDRAWAL', 50),
    operation(a.id, 'WITHDRAWAL', 50),
  ]);
  assert.deepEqual(pair.map(op => op.status).sort(), ['COMPLETED', 'FAILED']);
  assert.equal((await call(account + '/' + a.id)).balance, 20);
  assert.equal((await call(account + '/' + b.id)).balance, 30);
  assert.equal((await call(tx + '?userId=' + a.id + '&status=FAILED')).total, 2);
  t.diagnostic('PASS: Kafka processing, transfers, concurrent withdrawals and history; balances 20 / 30');

  await call(account + '/' + a.id, undefined, 204, {}, 'DELETE');
  await call(account + '/' + a.id, undefined, 404);
  assert.equal((await call(account + '/search?login=' + a.login)).total, 0);
  assert.equal(await redis.get(key), null);
  await call(auth + '/login', { login: a.login, password }, 401);
  await call(auth + '/refresh', { refresh: fresh.refresh }, 401);
  await call(auth + '/me', undefined, 401, { Authorization: 'Bearer ' + fresh.access });
  await call(account + '/' + b.id, undefined, 204, {}, 'DELETE');
  t.diagnostic('PASS: user deletion, cache removal and revoked access');
});
