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
    return this.users.delete(id);
  }
}
