import { DataSource, DataSourceOptions } from 'typeorm';
import { Company } from '../modules/companies/entities/company.entity';
import { Order } from '../modules/orders/entities/order.entity';
import { RefundRecord } from '../modules/payment/entities/refund-record.entity';
import { Review } from '../modules/reviews/entities/review.entity';
import { Settlement } from '../modules/settlement/entities/settlement.entity';
import { SystemLog } from '../modules/system/entities/system-log.entity';
import { Team } from '../modules/teams/entities/team.entity';
import { Certificate } from '../modules/training/entities/certificate.entity';
import { SystemConfig } from '../modules/users/entities/system-config.entity';
import { User } from '../modules/users/entities/user.entity';
import { WithdrawalAccount } from '../modules/withdrawals/entities/withdrawal-account.entity';
import { Withdrawal } from '../modules/withdrawals/entities/withdrawal.entity';
import { WorkerService } from '../modules/worker-services/entities/worker-service.entity';
import { Worker } from '../modules/workers/entities/worker.entity';
import { WorkerFavorite } from '../modules/workers/entities/worker-favorite.entity';

/**
 * DataSource 配置唯一入口：
 * database.module（应用启动）与 scripts/migrate（CLI）共用，避免两处配置漂移。
 *
 * 实体显式登记，不依赖 glob：Windows 盘符路径 + TypeORM 版本差异常导致 glob 命中 0 个文件，
 * 表现为「表建不出来 / No metadata for X was found」。新增实体时在这里补一行即可。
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

const entities = [
  Company,
  Order,
  RefundRecord,
  Review,
  Settlement,
  SystemLog,
  Team,
  Certificate,
  SystemConfig,
  User,
  WithdrawalAccount,
  Withdrawal,
  WorkerService,
  Worker,
  WorkerFavorite,
];

export function buildDataSourceOptions(db: DbSettings): DataSourceOptions {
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
