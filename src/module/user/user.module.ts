import { SessionStore } from '../../session-store.js';
import { UserRepository } from './user.repository.js';
import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { User } from './user.entity.js';
import { UserController } from './user.controller.js';
import { UserService } from './user.service.js';

@Module({
  imports: [TypeOrmModule.forFeature([User])],
  controllers: [UserController],
  providers: [SessionStore, UserService, UserRepository],
})
export class UserModule {}
