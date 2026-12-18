import { SessionStore } from '../../session-store.js';
import type { UserFilterDto } from './user.dto.js';
import { argon2, randomBytes, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';
import {
  BadRequestException,
  ConflictException,
  Inject,
  Injectable,
  UnauthorizedException,
  NotFoundException,
} from '@nestjs/common';
import { UserRepository } from './user.repository.js';
import { QueryFailedError } from 'typeorm';
import { User } from './user.entity.js';
import type { CreateUserDto, UpdateUserDto, SignInDto } from './user.dto.js';

@Injectable()
export class UserService {
  constructor(
    @Inject(UserRepository) private readonly users: UserRepository,
    @Inject(SessionStore) private readonly sessions: SessionStore,
  ) {}

  search(filter: UserFilterDto) {
    return this.users.search(filter);
  }
  findAll() {
    return this.users.findAll();
  }

  async findOne(id: string) {
    const user = await this.users.findById(id);
    if (!user) throw new NotFoundException('Пользователь не найден');
    return user;
  }

  private async save(user: Partial<User>) {
    try {
      return await this.users.save(user);
    } catch (error) {
      if (
        error instanceof QueryFailedError &&
        (error.driverError as { code?: string }).code === '23505'
      ) {
        throw new ConflictException(
          'Логин, телефон или email уже используется',
        );
      }
      throw error;
    }
  }

  private hashPassword(password: string, salt: Buffer) {
    return promisify(argon2)('argon2id', {
      message: password,
      nonce: salt,
      memory: 65536,
      passes: 3,
      parallelism: 1,
      tagLength: 32,
    });
  }

  async verify({ login, password }: SignInDto) {
    const user = await this.users.findByLogin(login);
    if (!user?.passwordHash) throw new UnauthorizedException();
    const [salt, savedHash] = user.passwordHash.split(':');
    const hash = await this.hashPassword(password, Buffer.from(salt, 'hex'));
    if (!timingSafeEqual(hash, Buffer.from(savedHash, 'hex'))) {
      throw new UnauthorizedException();
    }
    return { userId: user.id, login: user.login };
  }

  async create(dto: CreateUserDto) {
    const { password, ...profile } = dto;
    const salt = randomBytes(16);
    const hash = await this.hashPassword(password, salt);
    const passwordHash = salt.toString('hex') + ':' + hash.toString('hex');
    const user = await this.save({ ...profile, passwordHash });

    return this.findOne(user.id);
  }

  async update(id: string, dto: UpdateUserDto) {
    if (Object.values(dto).every((value) => value === undefined)) {
      throw new BadRequestException('Укажите хотя бы одно поле');
    }
    const user = await this.findOne(id);
    await this.save({ id: user.id, ...dto });
    return this.findOne(id);
  }

  async remove(id: string) {
    const user = await this.findOne(id);
    if (user.login) await this.sessions.remove(user.login);
    const result = await this.users.remove(id);
    if (!result.affected) throw new NotFoundException('Пользователь не найден');
  }
}
