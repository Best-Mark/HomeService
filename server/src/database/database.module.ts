import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';
import { buildDataSourceOptions } from './data-source.factory';

/**
 * 数据库唯一入口。开发默认 SQLite（零外部依赖、开箱即跑），
 * 生产把 DB_TYPE=mysql 即可切换，实体层无需改动。
 * 配置构建委托给 data-source.factory（与 migrate CLI 共用，避免漂移）。
 */
@Module({
  imports: [
    TypeOrmModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (config: ConfigService) =>
        buildDataSourceOptions({
          type: config.get<string>('db.type')!,
          sqlitePath: config.get<string>('db.sqlitePath')!,
          host: config.get<string>('db.host')!,
          port: config.get<number>('db.port')!,
          username: config.get<string>('db.username')!,
          password: config.get<string>('db.password')!,
          database: config.get<string>('db.database')!,
          synchronize: config.get<boolean>('db.synchronize')!,
          logging: config.get<boolean>('db.logging')!,
        }),
      dataSourceFactory: async (options) => {
        const ds = new DataSource(options as any);
        return ds.initialize();
      },
    }),
  ],
})
export class DatabaseModule {}
