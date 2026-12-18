import { Profile1797000000002 } from './profile.js';
import { Receipts1797000000001 } from './receipts.js';
import { InitialSchema1797000000000 } from './initial.js';
import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';

@Module({
  imports: [
    TypeOrmModule.forRootAsync({
      imports: [ConfigModule.forRoot({ envFilePath: 'docker/.env' })],
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        type: 'postgres' as const,
        host: config.get('DB_HOST', '127.0.0.1'),
        port: Number(config.get('DB_PORT', '5433')),
        username: 'postgres',
        password: config.getOrThrow<string>('DB_PASSWORD'),
        database: 'account',
        autoLoadEntities: true,
        synchronize: false,
        migrations: [InitialSchema1797000000000, Receipts1797000000001,Profile1797000000002],
        migrationsRun: process.env.RUN_MIGRATIONS !== 'false',
        uuidExtension: 'pgcrypto',
        installExtensions: false,
      }),
    }),
  ],
})
export class DatabaseModule {}
