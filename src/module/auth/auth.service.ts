import { SessionStore } from '../../session-store.js';
import {
  Injectable,
  UnauthorizedException,
  ServiceUnavailableException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { randomUUID } from 'node:crypto';
import type { SignInDto } from '../user/user.dto.js';

type Identity = { userId: string; login: string };

@Injectable()
export class AuthService {
  private readonly account =
    (process.env.ACCOUNT_URL ?? 'http://127.0.0.1:3000') + '/user';
  private readonly accessKey = process.env.JWT_ACCESS_SECRET;
  private readonly refreshKey = process.env.JWT_REFRESH_SECRET;

  constructor(
    private readonly jwt: JwtService,
    private readonly sessions: SessionStore,
  ) {
    if (
      !this.accessKey ||
      !this.refreshKey ||
      this.accessKey === this.refreshKey
    )
      throw new Error('В docker/.env нужны два разных ключа JWT');
  }

  private async request(path: string, options?: RequestInit) {
    const response = await fetch(this.account + path, {
      ...options,
      signal: AbortSignal.timeout(5000),
    }).catch(() => {
      throw new ServiceUnavailableException('Account недоступен');
    });
    if (response.status === 401 || response.status === 404)
      throw new UnauthorizedException(
        'Проверьте логин и пароль или войдите заново',
      );
    if (!response.ok) throw new ServiceUnavailableException('Ошибка Account');
    return response.json();
  }

  private tokens({ userId, login }: Identity) {
    const payload = { userId, login };
    return {
      access: this.jwt.sign(payload, {
        secret: this.accessKey,
        expiresIn: '15m',
        jwtid: randomUUID(),
      }),
      refresh: this.jwt.sign(payload, {
        secret: this.refreshKey,
        expiresIn: '7d',
        jwtid: randomUUID(),
      }),
    };
  }

  async login(dto: SignInDto) {
    const user = await this.request('/verification', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(dto),
    });
    await this.sessions.save(user.login, user.userId);
    return this.tokens(user);
  }

  private verify(token: string, secret: string | undefined) {
    try {
      return this.jwt.verify<Identity>(token, {
        secret,
        algorithms: ['HS256'],
      });
    } catch {
      throw new UnauthorizedException('Токен недействителен или истёк');
    }
  }

  async refresh(token: string) {
    const identity = this.verify(token, this.refreshKey);
    if ((await this.sessions.get(identity.login)) !== identity.userId) {
      await this.request('/' + identity.userId);
      await this.sessions.save(identity.login, identity.userId);
    }
    return this.tokens(identity);
  }

  profile(header?: string) {
    if (!header?.startsWith('Bearer ')) throw new UnauthorizedException();
    const identity = this.verify(header.slice(7), this.accessKey);
    return this.request('/' + identity.userId);
  }
}
