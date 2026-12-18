import { strict as assert } from 'node:assert';
import { randomUUID } from 'node:crypto';
import { setTimeout as wait } from 'node:timers/promises';

const account = 'http://127.0.0.1:3000/user',
  tx = 'http://127.0.0.1:3002/transaction',
  auth = 'http://127.0.0.1:3001/auth';
async function call(url, body, code = 200, headers = {}) {
  const response = await fetch(url, {
    method: body ? 'POST' : 'GET',
    headers: { 'Content-Type': 'application/json', ...headers },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(15000),
  });
  assert.equal(response.status, code, url + ' HTTP ' + response.status);
  return response.json();
}
const seed = String(Date.now()).slice(-9);
const password = randomUUID();
function user(n) {
  return call(
    account,
    {
      firstName: 'Test',
      lastName: 'Lab',
      middleName: 'Demo',
      phone: '+79' + seed + n,
      login: 'lab' + seed + n,
      email: seed + n + '@example.com',
      password,
    },
    201,
  );
}
async function operation(transactionType, amount, recipient) {
  const op = await call(
    tx,
    { userId: a.id, amount, transactionType, recipient },
    201,
  );
  for (let i = 0; i < 60; i++) {
    const row = await call(tx + '/' + op.id);
    if (row.status !== 'INPROGRESS') return row;
    await wait(500);
  }
  throw Error('Timeout ' + op.id);
}

const a = await user(1),
  b = await user(2);
assert.equal((await call(account + '/search?login=' + a.login)).total, 1);
if (!process.env.SKIP_AUTH) {
  const tokens = await call(auth + '/login', { login: a.login, password });
  await call(auth + '/me', undefined, 401);
  const profile = await call(auth + '/me', undefined, 200, {
    Authorization: 'Bearer ' + tokens.access,
  });
  assert.equal(profile.id, a.id);
  assert(!('passwordHash' in profile));
  const fresh = await call(auth + '/refresh', { refresh: tokens.refresh });
  assert.notEqual(fresh.access, tokens.access);
  await call(
    auth + '/login',
    { login: a.login, password: 'wrong-password' },
    401,
  );
  console.log('Auth and Redis OK');
}
await call(tx, { userId: a.id, transactionType: 'DEPOSIT', amount: -100 }, 400);
await call(
  tx,
  { userId: a.id, transactionType: 'TRANSFER', recipient: a.id, amount: 10 },
  400,
);
const deposit = await operation('DEPOSIT', 100);
assert.equal(deposit.status, 'COMPLETED');
await call(account + '/balance/' + deposit.id, {});
assert.equal((await call(account + '/' + a.id)).balance, 100);
assert.equal((await operation('TRANSFER', 30, b.id)).status, 'COMPLETED');
assert.equal((await operation('TRANSFER', 80, b.id)).status, 'FAILED');
assert.equal((await call(account + '/' + b.id)).balance, 30);
const pair = await Promise.all([
  operation('WITHDRAWAL', 50),
  operation('WITHDRAWAL', 50),
]);
assert.deepEqual(pair.map((op) => op.status).sort(), ['COMPLETED', 'FAILED']);
assert.equal((await call(account + '/' + a.id)).balance, 20);
assert.equal((await call(tx + '?userId=' + a.id + '&status=FAILED')).total, 2);
console.log(
  'Operation history, duplicate delivery, transfer and overdraft checks OK',
);
