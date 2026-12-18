import { AuthService } from './auth.service.js';
import { JwtService } from '@nestjs/jwt';
import { vi } from 'vitest';
import { randomUUID } from 'node:crypto';

describe('Auth', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });
  it('distinguishes access and refresh tokens', async () => {
    vi.stubEnv('JWT_ACCESS_SECRET', randomUUID());
    vi.stubEnv('JWT_REFRESH_SECRET', randomUUID());
    vi.stubGlobal(
      'fetch',
      vi
        .fn()
        .mockResolvedValue({
          ok: true,
          json: async () => ({ login: 'student', userId: '42' }),
        }),
    );
    const auth = new AuthService(new JwtService(), {
      save: vi.fn(),
      get: async () => '42',
    } as any);
    const tokens = await auth.login({
      login: 'student',
      password: 'only-for-test',
    });
    expect(() => auth.profile()).toThrow();
    expect(() => auth.profile('Bearer ' + tokens.refresh)).toThrow();
    await expect(auth.refresh(tokens.access)).rejects.toThrow();
    expect((await auth.refresh(tokens.refresh)).access).not.toEqual(
      tokens.access,
    );
  });
});
