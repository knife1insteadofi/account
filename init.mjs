import { existsSync, writeFileSync } from 'node:fs';
import { randomBytes } from 'node:crypto';

const file = 'docker/.env';
if (existsSync(file)) {
  console.log('docker/.env уже существует. Текущие настройки сохранены.');
} else {
  const keys = ['DB_PASSWORD', 'JWT_ACCESS_SECRET', 'JWT_REFRESH_SECRET', 'REDIS_PASSWORD'];
  const lines = keys.map(key => key + '=' + randomBytes(32).toString('hex'));
  writeFileSync(file, lines.join('\n') + '\n', { flag: 'wx', mode: 0o600 });
  console.log('Файл docker/.env создан.');
}
