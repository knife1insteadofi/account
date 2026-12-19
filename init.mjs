import { existsSync, writeFileSync } from 'node:fs';
import { randomBytes } from 'node:crypto';

const file = process.argv.includes('--e2e') ? 'docker/.env.e2e' : 'docker/.env';
if (existsSync(file)) {
  console.log(file + " ready.");
} else {
  const keys = ['DB_PASSWORD', 'JWT_ACCESS_SECRET', 'JWT_REFRESH_SECRET', 'REDIS_PASSWORD'];
  const lines = keys.map(key => key + '=' + randomBytes(32).toString('hex'));
  writeFileSync(file, lines.join('\n') + '\n', { flag: 'wx', mode: 0o600 });
  console.log(file + " ready.");
}
