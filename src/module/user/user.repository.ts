import type { UserFilterDto } from './user.dto.js';
import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User } from './user.entity.js';

@Injectable()
export class UserRepository {
  constructor(
    @InjectRepository(User) private readonly users: Repository<User>,
  ) {}

  findByLogin(login: string) {
    return this.users.findOne({
      where: { login },
      select: { id: true, login: true, passwordHash: true },
    });
  }

  async search(filter: UserFilterDto) {
    const { id, login, phone, page, limit } = filter;
    const [items, total] = await this.users.findAndCount({
      where: {
        ...(id && { id }),
        ...(login && { login: login.toLowerCase() }),
        ...(phone && {
          phone: phone.replace(/[\s()-]/g, '').replace(/^8(?=\d{10}$)/, '+7'),
        }),
      },
      order: { id: 'ASC' },
      skip: (page - 1) * limit,
      take: limit,
    });
    return { items, total, page, limit };
  }

  findAll() {
    return this.users.find();
  }

  findById(id: string) {
    return this.users.findOneBy({ id });
  }

  save(user: Partial<User>) {
    return this.users.save(user);
  }

  remove(id: string) {
    return this.users.softDelete(id);
  }
}
