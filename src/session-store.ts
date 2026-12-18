import { Injectable, OnModuleDestroy } from '@nestjs/common';
import { Redis } from 'ioredis';

@Injectable()
export class SessionStore implements OnModuleDestroy {
  private redis = new Redis({
    host: process.env.REDIS_HOST ?? '127.0.0.1',
    port: Number(process.env.REDIS_PORT ?? 6381),
    password: process.env.REDIS_PASSWORD,
    maxRetriesPerRequest: 1,
    lazyConnect: true,
  });

  save(login: string, userId: string) {
    return this.redis.set('user:' + login, userId, 'EX', 900);
  }

  get(login: string) {
    return this.redis.get('user:' + login);
  }

  remove(login: string) {
    return this.redis.del('user:' + login);
  }

  onModuleDestroy() {
    this.redis.disconnect();
  }
}
