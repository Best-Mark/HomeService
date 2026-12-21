import { join } from 'node:path';
import { DataSource, DataSourceOptions } from 'typeorm';

/**
 * DataSource 配置唯一入口：
 * database.module（应用启动）与 scripts/migrate（CLI）共用，避免两处配置漂移。
 */
export interface DbSettings {
  type: string;
  sqlitePath: string;
  host: string;
  port: number;
  username: string;
  password: string;
  database: string;
  synchronize: boolean;
  logging: boolean;
}

export function buildDataSourceOptions(db: DbSettings): DataSourceOptions {
  const entities = [join(__dirname, '..', 'modules', '**', 'entities', '*.entity{.ts,.js}')];
  const common = {
    entities,
    synchronize: db.synchronize,
    logging: db.logging,
    retryAttempts: 5,
    retryDelay: 1500,
  };
  if (db.type === 'mysql') {
    return {
      type: 'mysql',
      host: db.host,
      port: db.port,
      username: db.username,
      password: db.password,
      database: db.database,
      charset: 'utf8mb4',
      ...common,
    };
  }
  return {
    type: 'better-sqlite3',
    database: db.sqlitePath,
    ...common,
  };
}
