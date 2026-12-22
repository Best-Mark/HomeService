import { DataSource } from 'typeorm';

/**
 * 版本化数据库结构迁移（借鉴 MShop server/src/utils/schemaMigrations.js 的契约，
 * 按本项目 TypeORM + SQLite/MySQL 双栈重写）。
 *
 * 背景：TypeORM synchronize 只管「实体对得上的结构」，补列/补索引/数据回填这类
 * 存量库演进没有版本号、不留记录、不可审计——线上到底补没补某一列，只能翻启动日志碰运气。
 *
 * 现在：每条结构变更登记在「schema_migrations」表里
 * （id / 分组 / 说明 / 状态 / 耗时 / 错误 / 时间），
 * `npm run migrate status` 可随时查看当前数据库处于哪个版本、有没有失败项。
 *
 * 规则（重要）：
 *  1. 迁移 id 是「稳定标识」，一旦发布就不可修改或改名——改名等同于新迁移。
 *  2. 新增迁移只能【追加到数组末尾】，不要插队（顺序即执行顺序）。
 *  3. 迁移函数必须自身幂等（先探测再改），老库补登记时不会产生实际变更。
 *  4. 迁移函数返回 { changed: boolean }：
 *        true  = 本次真的改了结构/数据（状态记为 applied）
 *        false = 本来就满足（状态记为 present，即「历史已存在、本次补登记」）
 *  5. 失败的迁移不会被登记为完成（记 failed 备查），下次启动自动重试。
 *  6. 回滚：结构变更的自动回滚风险高于收益，本模块只做「正向 + 记录」；
 *     需要回退时用 `npm run migrate status` 查到已应用项，再手工执行逆向 SQL 或恢复备份。
 */

export const MIGRATIONS_TABLE = 'schema_migrations';

export interface MigrationContext {
  dataSource: DataSource;
  /** mysql 时为库名；sqlite 时为 null */
  database: string | null;
  isMysql: boolean;
}

export interface Migration {
  /** 稳定标识（发布后不可改名），形如 orders.index.idx_orders_status_created */
  id: string;
  /** 所属分组（表名/模块） */
  grp: string;
  /** 人类可读说明 */
  descr: string;
  run: (ctx: MigrationContext) => Promise<{ changed: boolean }>;
}

/** 重复列 / 重复索引：并发启动或历史遗留时的正常情况，不视为失败 */
const isIgnorable = (e: any): boolean => {
  const errno = e?.errno ?? e?.original?.errno;
  if ([1060, 1061, 1091].includes(Number(errno))) return true; // MySQL: dup field / dup key / can't drop
  const msg = String(e?.message || '');
  return /duplicate column name|already exists/i.test(msg); // SQLite
};

export async function columnExists(ctx: MigrationContext, table: string, column: string): Promise<boolean> {
  if (ctx.isMysql) {
    const rows: any[] = await ctx.dataSource.query(
      'SELECT COUNT(*) AS cnt FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = ? AND TABLE_NAME = ? AND COLUMN_NAME = ?',
      [ctx.database, table, column],
    );
    return Number(rows?.[0]?.cnt ?? 0) > 0;
  }
  // SQLite：PRAGMA 不支持参数绑定，表名来自代码常量（非用户输入）
  const rows: any[] = await ctx.dataSource.query(`PRAGMA table_info("${table}")`);
  return (rows || []).some((r) => String(r.name) === column);
}

export async function indexExists(ctx: MigrationContext, table: string, indexName: string): Promise<boolean> {
  if (ctx.isMysql) {
    const rows: any[] = await ctx.dataSource.query(
      'SELECT COUNT(*) AS cnt FROM information_schema.statistics WHERE TABLE_SCHEMA = ? AND TABLE_NAME = ? AND INDEX_NAME = ?',
      [ctx.database, table, indexName],
    );
    return Number(rows?.[0]?.cnt ?? 0) > 0;
  }
  const rows: any[] = await ctx.dataSource.query(
    `SELECT name FROM sqlite_master WHERE type = 'index' AND tbl_name = ? AND name = ?`,
    [table, indexName],
  );
  return (rows || []).length > 0;
}

export async function tableExists(ctx: MigrationContext, table: string): Promise<boolean> {
  if (ctx.isMysql) {
    const rows: any[] = await ctx.dataSource.query(
      'SELECT COUNT(*) AS cnt FROM information_schema.TABLES WHERE TABLE_SCHEMA = ? AND TABLE_NAME = ?',
      [ctx.database, table],
    );
    return Number(rows?.[0]?.cnt ?? 0) > 0;
  }
  const rows: any[] = await ctx.dataSource.query(
    `SELECT name FROM sqlite_master WHERE type = 'table' AND name = ?`,
    [table],
  );
  return (rows || []).length > 0;
}

/** 生成「缺列才补」的迁移函数 */
export const addColumnIfMissing =
  (table: string, column: string, sql: string): Migration['run'] =>
  async (ctx) => {
    try {
      if (await columnExists(ctx, table, column)) return { changed: false };
      await ctx.dataSource.query(sql);
      return { changed: true };
    } catch (e) {
      if (isIgnorable(e)) return { changed: false };
      throw e;
    }
  };

/** 生成「缺索引才建」的迁移函数（unique 必须与历史 SQL 保持一致） */
export const addIndexIfMissing =
  (table: string, indexName: string, columns: string[], opts: { unique?: boolean } = {}): Migration['run'] =>
  async (ctx) => {
    try {
      if (await indexExists(ctx, table, indexName)) return { changed: false };
      const kind = opts.unique ? 'UNIQUE INDEX' : 'INDEX';
      await ctx.dataSource.query(`CREATE ${kind} ${indexName} ON ${table} (${columns.join(', ')})`);
      return { changed: true };
    } catch (e) {
      if (isIgnorable(e)) return { changed: false };
      throw e;
    }
  };

// ─────────────────────────────────────────────────────────────
// 迁移清单（只允许【追加到数组末尾】）
// 列名与实体属性名一致（TypeORM 默认驼峰列名）。
// ─────────────────────────────────────────────────────────────
export const SCHEMA_MIGRATIONS: Migration[] = [
  // ── 订单热路径复合索引（实体上只有单列 @Index，列表/派单/关单扫描靠这里）──
  {
    id: 'orders.index.idx_orders_status_created',
    grp: 'orders',
    descr: '订单状态+创建时间复合索引（列表分页、超时关单扫描）',
    run: addIndexIfMissing('orders', 'idx_orders_status_created', ['status', 'createdAt']),
  },
  {
    id: 'orders.index.idx_orders_customer_status',
    grp: 'orders',
    descr: '用户订单列表复合索引（customerId + status）',
    run: addIndexIfMissing('orders', 'idx_orders_customer_status', ['customerId', 'status']),
  },
  {
    id: 'orders.index.idx_orders_worker_status',
    grp: 'orders',
    descr: '师傅接单列表复合索引（workerId + status）',
    run: addIndexIfMissing('orders', 'idx_orders_worker_status', ['workerId', 'status']),
  },
  {
    id: 'workers.index.idx_workers_status_loc',
    grp: 'workers',
    descr: 'LBS 派单与僵尸接单检查索引（status + locationUpdatedAt）',
    run: addIndexIfMissing('workers', 'idx_workers_status_loc', ['status', 'locationUpdatedAt']),
  },
  {
    id: 'system_logs.index.idx_system_logs_kind_created',
    grp: 'system_logs',
    descr: '系统日志按类型+时间倒序查询索引',
    run: addIndexIfMissing('system_logs', 'idx_system_logs_kind_created', ['kind', 'createdAt']),
  },
  {
    id: 'worker_console.tables.v1',
    grp: 'worker_console',
    descr: '师傅独立端：推广服务、收款账户、提现申请三张表',
    run: async (ctx) => {
      const names = ['worker_services', 'withdrawal_accounts', 'withdrawals'];
      const existing: Record<string, boolean> = {};
      for (const name of names) existing[name] = await tableExists(ctx, name);
      if (names.every((name) => existing[name])) return { changed: false };

      if (ctx.isMysql) {
        if (!existing.worker_services) {
          await ctx.dataSource.query(`
            CREATE TABLE worker_services (
              id INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
              workerId INT NOT NULL,
              title VARCHAR(60) NOT NULL,
              serviceType VARCHAR(40) NOT NULL,
              description TEXT NULL,
              price DECIMAL(10,2) NOT NULL,
              durationHours INT NOT NULL DEFAULT 1,
              coverUrl VARCHAR(300) NULL,
              promoCode VARCHAR(16) NOT NULL,
              status TINYINT NOT NULL DEFAULT 1,
              viewCount INT NOT NULL DEFAULT 0,
              orderCount INT NOT NULL DEFAULT 0,
              createdAt DATETIME NOT NULL,
              updatedAt DATETIME NOT NULL,
              UNIQUE KEY uk_worker_services_promo (promoCode),
              KEY idx_worker_services_worker (workerId)
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
          `);
        }
        if (!existing.withdrawal_accounts) {
          await ctx.dataSource.query(`
            CREATE TABLE withdrawal_accounts (
              id INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
              workerId INT NOT NULL,
              type VARCHAR(16) NOT NULL,
              accountEncrypted TEXT NOT NULL,
              accountName VARCHAR(64) NOT NULL,
              bankName VARCHAR(64) NULL,
              updatedAt DATETIME NOT NULL,
              UNIQUE KEY uk_withdrawal_account_worker_type (workerId, type)
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
          `);
        }
        if (!existing.withdrawals) {
          await ctx.dataSource.query(`
            CREATE TABLE withdrawals (
              id INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
              withdrawalNo VARCHAR(32) NOT NULL,
              workerId INT NOT NULL,
              amount DECIMAL(10,2) NOT NULL,
              fee DECIMAL(10,2) NOT NULL DEFAULT 0,
              status TINYINT NOT NULL DEFAULT 0,
              target VARCHAR(16) NOT NULL,
              accountSnapshot VARCHAR(120) NOT NULL,
              accountName VARCHAR(64) NULL,
              remark TEXT NULL,
              paidAt DATETIME NULL,
              requestedAt DATETIME NOT NULL,
              updatedAt DATETIME NOT NULL,
              UNIQUE KEY uk_withdrawals_no (withdrawalNo),
              KEY idx_withdrawals_worker (workerId)
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
          `);
        }
      } else {
        if (!existing.worker_services) {
          await ctx.dataSource.query(`
            CREATE TABLE worker_services (
              id INTEGER PRIMARY KEY AUTOINCREMENT,
              workerId INTEGER NOT NULL,
              title VARCHAR(60) NOT NULL,
              serviceType VARCHAR(40) NOT NULL,
              description TEXT NULL,
              price DECIMAL(10,2) NOT NULL,
              durationHours INTEGER NOT NULL DEFAULT 1,
              coverUrl VARCHAR(300) NULL,
              promoCode VARCHAR(16) NOT NULL,
              status INTEGER NOT NULL DEFAULT 1,
              viewCount INTEGER NOT NULL DEFAULT 0,
              orderCount INTEGER NOT NULL DEFAULT 0,
              createdAt DATETIME NOT NULL,
              updatedAt DATETIME NOT NULL,
              UNIQUE (promoCode)
            )
          `);
        }
        if (!existing.withdrawal_accounts) {
          await ctx.dataSource.query(`
            CREATE TABLE withdrawal_accounts (
              id INTEGER PRIMARY KEY AUTOINCREMENT,
              workerId INTEGER NOT NULL,
              type VARCHAR(16) NOT NULL,
              accountEncrypted TEXT NOT NULL,
              accountName VARCHAR(64) NOT NULL,
              bankName VARCHAR(64) NULL,
              updatedAt DATETIME NOT NULL,
              UNIQUE (workerId, type)
            )
          `);
        }
        if (!existing.withdrawals) {
          await ctx.dataSource.query(`
            CREATE TABLE withdrawals (
              id INTEGER PRIMARY KEY AUTOINCREMENT,
              withdrawalNo VARCHAR(32) NOT NULL,
              workerId INTEGER NOT NULL,
              amount DECIMAL(10,2) NOT NULL,
              fee DECIMAL(10,2) NOT NULL DEFAULT 0,
              status INTEGER NOT NULL DEFAULT 0,
              target VARCHAR(16) NOT NULL,
              accountSnapshot VARCHAR(120) NOT NULL,
              accountName VARCHAR(64) NULL,
              remark TEXT NULL,
              paidAt DATETIME NULL,
              requestedAt DATETIME NOT NULL,
              updatedAt DATETIME NOT NULL,
              UNIQUE (withdrawalNo)
            )
          `);
        }
      }
      return { changed: true };
    },
  },
  {
    id: 'orders.column.match_radius',
    grp: 'orders',
    descr: '订单智能匹配半径（米），默认 5000',
    run: addColumnIfMissing(
      'orders',
      'matchRadius',
      'ALTER TABLE orders ADD COLUMN matchRadius INTEGER NOT NULL DEFAULT 5000',
    ),
  },
  {
    id: 'orders.column.service_timeline',
    grp: 'orders',
    descr: '订单服务记录：接单/开工时间（签到与完工已有）',
    run: async (ctx) => {
      const accepted = await addColumnIfMissing(
        'orders',
        'acceptedAt',
        'ALTER TABLE orders ADD COLUMN acceptedAt DATETIME NULL',
      )(ctx);
      const started = await addColumnIfMissing(
        'orders',
        'startedAt',
        'ALTER TABLE orders ADD COLUMN startedAt DATETIME NULL',
      )(ctx);
      return { changed: accepted.changed || started.changed };
    },
  },
  {
    id: 'orders.column.confirmed_at',
    grp: 'orders',
    descr: '订单客户确认/超时自动完成时间',
    run: addColumnIfMissing(
      'orders',
      'confirmedAt',
      'ALTER TABLE orders ADD COLUMN confirmedAt DATETIME NULL',
    ),
  },
  {
    id: 'reviews.table.v1',
    grp: 'reviews',
    descr: '客户评价：一单一评，评分回填师傅档案用于推荐',
    run: async (ctx) => {
      if (await tableExists(ctx, 'reviews')) return { changed: false };
      if (ctx.isMysql) {
        await ctx.dataSource.query(`
          CREATE TABLE reviews (
            id INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
            orderId INT NOT NULL,
            workerId INT NOT NULL,
            customerId INT NOT NULL,
            rating TINYINT NOT NULL,
            comment VARCHAR(500) NULL,
            createdAt DATETIME NOT NULL,
            UNIQUE KEY uk_reviews_order (orderId),
            KEY idx_reviews_worker (workerId)
          ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
        `);
      } else {
        await ctx.dataSource.query(`
          CREATE TABLE reviews (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            orderId INTEGER NOT NULL,
            workerId INTEGER NOT NULL,
            customerId INTEGER NOT NULL,
            rating INTEGER NOT NULL,
            comment VARCHAR(500) NULL,
            createdAt DATETIME NOT NULL,
            UNIQUE (orderId)
          )
        `);
        await ctx.dataSource.query('CREATE INDEX IF NOT EXISTS idx_reviews_worker ON reviews (workerId)');
      }
      return { changed: true };
    },
  },
  {
    id: 'workers.column.review_count',
    grp: 'workers',
    descr: '师傅评价数，供 C 端展示与推荐参考',
    run: addColumnIfMissing(
      'workers',
      'reviewCount',
      'ALTER TABLE workers ADD COLUMN reviewCount INTEGER NOT NULL DEFAULT 0',
    ),
  },
  {
    id: 'orders.column.expires_at',
    grp: 'orders',
    descr: '需求有效期：新发布写入，存量未接单按默认72小时回填',
    run: async (ctx) => {
      const column = await addColumnIfMissing(
        'orders',
        'expiresAt',
        'ALTER TABLE orders ADD COLUMN expiresAt DATETIME NULL',
      )(ctx);
      // 回填用固定默认 72h：此时运营配置可能尚未 seed，且迁移按发布时口径稳定演进。
      const sql = ctx.isMysql
        ? 'UPDATE orders SET expiresAt = DATE_ADD(createdAt, INTERVAL 72 HOUR) WHERE expiresAt IS NULL AND workerId IS NULL AND status IN (0,1,2)'
        : "UPDATE orders SET expiresAt = datetime(createdAt, '+72 hours') WHERE expiresAt IS NULL AND workerId IS NULL AND status IN (0,1,2)";
      const res: any = await ctx.dataSource.query(sql);
      const backfilled = Number(res?.affectedRows ?? res?.changes ?? 0);
      return { changed: column.changed || backfilled > 0 };
    },
  },
  {
    id: 'orders.index.idx_orders_status_expires',
    grp: 'orders',
    descr: '状态+有效期复合索引（大厅过滤与过期下架扫描）',
    run: addIndexIfMissing('orders', 'idx_orders_status_expires', ['status', 'expiresAt']),
  },
  {
    id: 'certificates.column.skills',
    grp: 'certificates',
    descr: '证书认可的培训工种：师傅技能以证书为准，存量证书留空兼容',
    run: addColumnIfMissing(
      'certificates',
      'skills',
      'ALTER TABLE certificates ADD COLUMN skills TEXT NULL',
    ),
  },
  {
    id: 'certificates.column.batch_no',
    grp: 'certificates',
    descr: '批量发证批次号，便于按批次导出与作废',
    run: addColumnIfMissing(
      'certificates',
      'batchNo',
      'ALTER TABLE certificates ADD COLUMN batchNo VARCHAR(32) NULL',
    ),
  },
  {
    id: 'certificates.index.batch_no',
    grp: 'certificates',
    descr: '批次号索引（批量发证检索）',
    run: addIndexIfMissing('certificates', 'idx_certificates_batch_no', ['batchNo']),
  },
  {
    id: 'workers.column.id_card_hash',
    grp: 'workers',
    descr: '身份证 HMAC：实名唯一性检索，一个身份证只能对应一个师傅档案',
    run: addColumnIfMissing(
      'workers',
      'idCardHash',
      'ALTER TABLE workers ADD COLUMN idCardHash VARCHAR(64) NULL',
    ),
  },
  {
    id: 'workers.index.id_card_hash_unique',
    grp: 'workers',
    descr: '身份证唯一索引（存量空值不冲突，MySQL/SQLite 均允许多个 NULL）',
    run: addIndexIfMissing('workers', 'idx_workers_id_card_hash', ['idCardHash'], { unique: true }),
  },
  {
    id: 'workers.column.verified_at',
    grp: 'workers',
    descr: '实名认证通过时间，未实名师傅可筛选补认证',
    run: addColumnIfMissing(
      'workers',
      'verifiedAt',
      'ALTER TABLE workers ADD COLUMN verifiedAt DATETIME NULL',
    ),
  },
  {
    id: 'workers.column.id_photos',
    grp: 'workers',
    descr: '身份证正反面私密照片 token（仅存 token，照片在私有目录，不经公开静态路径）',
    run: async (ctx) => {
      const a = await addColumnIfMissing(
        'workers',
        'idPhotoFront',
        'ALTER TABLE workers ADD COLUMN idPhotoFront VARCHAR(128) NULL',
      )(ctx);
      const b = await addColumnIfMissing(
        'workers',
        'idPhotoBack',
        'ALTER TABLE workers ADD COLUMN idPhotoBack VARCHAR(128) NULL',
      )(ctx);
      return { changed: a.changed || b.changed };
    },
  },
  {
    id: 'orders.columns.direct_assign',
    grp: 'orders',
    descr: '指定师傅撮合：撮合方式/指定师傅/指定状态/确认与决策截止时间',
    run: async (ctx) => {
      const cols = [
        ['assignMode', 'ALTER TABLE orders ADD COLUMN assignMode TINYINT NOT NULL DEFAULT 0'],
        ['preferredWorkerId', 'ALTER TABLE orders ADD COLUMN preferredWorkerId INT NULL'],
        ['directState', 'ALTER TABLE orders ADD COLUMN directState TINYINT NOT NULL DEFAULT 0'],
        ['decisionDeadline', 'ALTER TABLE orders ADD COLUMN decisionDeadline DATETIME NULL'],
        ['directConfirmDeadline', 'ALTER TABLE orders ADD COLUMN directConfirmDeadline DATETIME NULL'],
      ] as const;
      let changed = false;
      for (const [column, sql] of cols) {
        const result = await addColumnIfMissing('orders', column, sql)(ctx);
        changed = changed || result.changed;
      }
      const idx = await addIndexIfMissing('orders', 'idx_orders_preferred_worker', ['preferredWorkerId'])(ctx);
      return { changed: changed || idx.changed };
    },
  },
  {
    id: 'payment.table.refund_records',
    grp: 'payment',
    descr: '退款幂等记录：每单每原因唯一键，网关未接入时留待复核线索',
    run: async (ctx) => {
      if (await tableExists(ctx, 'refund_records')) return { changed: false };
      if (ctx.isMysql) {
        await ctx.dataSource.query(`
          CREATE TABLE refund_records (
            id INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
            idempotencyKey VARCHAR(64) NOT NULL,
            orderNo VARCHAR(64) NOT NULL,
            amount DECIMAL(12,2) NOT NULL,
            reason VARCHAR(64) NOT NULL,
            status VARCHAR(32) NOT NULL DEFAULT 'PENDING_GATEWAY',
            detail TEXT NULL,
            createdAt DATETIME NOT NULL,
            UNIQUE KEY uk_refund_idempotency (idempotencyKey),
            KEY idx_refund_order (orderNo)
          ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
        `);
      } else {
        await ctx.dataSource.query(`
          CREATE TABLE refund_records (
            id INTEGER PRIMARY KEY AUTOINCREMENT NOT NULL,
            idempotencyKey VARCHAR(64) NOT NULL,
            orderNo VARCHAR(64) NOT NULL,
            amount VARCHAR(20) NOT NULL,
            reason VARCHAR(64) NOT NULL,
            status VARCHAR(32) NOT NULL DEFAULT 'PENDING_GATEWAY',
            detail TEXT NULL,
            createdAt DATETIME NOT NULL,
            CONSTRAINT uk_refund_idempotency UNIQUE (idempotencyKey)
          )
        `);
        await ctx.dataSource.query('CREATE INDEX IF NOT EXISTS idx_refund_order ON refund_records (orderNo)');
      }
      return { changed: true };
    },
  },
  {
    id: 'workers.table.favorites',
    grp: 'workers',
    descr: 'C 端关注师傅关系：一用户一师傅唯一，仅本人可见关注列表',
    run: async (ctx) => {
      if (await tableExists(ctx, 'worker_favorites')) return { changed: false };
      if (ctx.isMysql) {
        await ctx.dataSource.query(`
          CREATE TABLE worker_favorites (
            id INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
            userId INT NOT NULL,
            workerId INT NOT NULL,
            createdAt DATETIME NOT NULL,
            UNIQUE KEY uk_favorite_user_worker (userId, workerId),
            KEY idx_favorite_worker (workerId)
          ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
        `);
      } else {
        await ctx.dataSource.query(`
          CREATE TABLE worker_favorites (
            id INTEGER PRIMARY KEY AUTOINCREMENT NOT NULL,
            userId INTEGER NOT NULL,
            workerId INTEGER NOT NULL,
            createdAt DATETIME NOT NULL,
            CONSTRAINT uk_favorite_user_worker UNIQUE (userId, workerId)
          )
        `);
        await ctx.dataSource.query('CREATE INDEX IF NOT EXISTS idx_favorite_worker ON worker_favorites (workerId)');
      }
      return { changed: true };
    },
  },
];

// ─────────────────────────────────────────────────────────────

export function migrationCtx(dataSource: DataSource): MigrationContext {
  const type = String((dataSource.options as any).type || '');
  const isMysql = type === 'mysql' || type === 'mariadb';
  const database = isMysql ? String((dataSource.options as any).database || '') || null : null;
  return { dataSource, database, isMysql };
}

/**
 * 登记表 DDL：MySQL / SQLite 双兼容
 * （TEXT 不能带默认值 → error 可空；时间用 ISO 字符串存 VARCHAR，两边都省事）。
 */
async function ensureRegistryTable(dataSource: DataSource) {
  await dataSource.query(`
    CREATE TABLE IF NOT EXISTS ${MIGRATIONS_TABLE} (
      id VARCHAR(120) NOT NULL,
      grp VARCHAR(64) NOT NULL DEFAULT '',
      descr VARCHAR(255) NOT NULL DEFAULT '',
      status VARCHAR(16) NOT NULL DEFAULT 'applied',
      duration_ms INTEGER NOT NULL DEFAULT 0,
      error TEXT NULL,
      applied_at VARCHAR(40) NOT NULL DEFAULT '',
      PRIMARY KEY (id)
    )
  `);
}

async function record(
  dataSource: DataSource,
  ctx: MigrationContext,
  mig: Migration,
  status: 'applied' | 'present' | 'failed',
  durationMs: number,
  error: string | null,
) {
  const params = [mig.id, mig.grp || '', mig.descr || '', status, durationMs, error || null, new Date().toISOString()];
  if (ctx.isMysql) {
    await dataSource.query(
      `INSERT INTO ${MIGRATIONS_TABLE} (id, grp, descr, status, duration_ms, error, applied_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE grp = VALUES(grp), descr = VALUES(descr), status = VALUES(status),
         duration_ms = VALUES(duration_ms), error = VALUES(error), applied_at = VALUES(applied_at)`,
      params,
    );
  } else {
    await dataSource.query(
      `INSERT INTO ${MIGRATIONS_TABLE} (id, grp, descr, status, duration_ms, error, applied_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT(id) DO UPDATE SET grp = excluded.grp, descr = excluded.descr, status = excluded.status,
         duration_ms = excluded.duration_ms, error = excluded.error, applied_at = excluded.applied_at`,
      params,
    );
  }
}

async function readRegistry(dataSource: DataSource): Promise<any[]> {
  const rows: any[] = await dataSource.query(
    `SELECT id, grp, descr, status, duration_ms, error, applied_at FROM ${MIGRATIONS_TABLE}`,
  );
  return rows || [];
}

export interface MigrationRunResult {
  applied: number;
  present: number;
  failed: number;
  known: number;
  failures: Array<{ id: string; message: string }>;
}

/**
 * 执行全部待应用的迁移（启动自愈与 CLI 共用入口）。
 * 已登记为 applied/present 的跳过；failed 的重试。
 */
export async function runSchemaMigrations(
  dataSource: DataSource,
  logger: { log: (...a: any[]) => void; error: (...a: any[]) => void } = console,
): Promise<MigrationRunResult> {
  await ensureRegistryTable(dataSource);
  const ctx = migrationCtx(dataSource);

  const existing = await readRegistry(dataSource);
  const done = new Set(
    existing.filter((r) => r.status === 'applied' || r.status === 'present').map((r) => String(r.id)),
  );

  let applied = 0;
  let present = 0;
  const failures: Array<{ id: string; message: string }> = [];

  for (const mig of SCHEMA_MIGRATIONS) {
    if (done.has(mig.id)) continue;
    const t0 = Date.now();
    try {
      const res = (await mig.run(ctx)) || { changed: false };
      const status = res.changed ? 'applied' : 'present';
      await record(dataSource, ctx, mig, status, Date.now() - t0, null);
      if (status === 'applied') {
        applied += 1;
        logger.log(`  ✅ 迁移 ${mig.id}（${mig.descr}）`);
      } else {
        present += 1;
        logger.log(`  · 迁移 ${mig.id} 结构已存在，补登记`);
      }
    } catch (e) {
      const ms = Date.now() - t0;
      const message = (e as Error).message;
      failures.push({ id: mig.id, message });
      try {
        await record(dataSource, ctx, mig, 'failed', ms, message);
      } catch {
        /* 记录失败不阻断 */
      }
      logger.error(`  ❌ 迁移 ${mig.id} 失败（下次启动会自动重试）: ${message}`);
    }
  }

  return { applied, present, failed: failures.length, known: done.size, failures };
}

/** 读取当前迁移状态（`npm run migrate status`）。 */
export async function migrationStatus(dataSource: DataSource) {
  await ensureRegistryTable(dataSource);
  const rows = await readRegistry(dataSource);
  const byId = new Map(rows.map((r) => [String(r.id), r]));
  return {
    total: SCHEMA_MIGRATIONS.length,
    pending: SCHEMA_MIGRATIONS.filter((m) => !byId.has(m.id) || byId.get(m.id)?.status === 'failed').map((m) => m.id),
    records: SCHEMA_MIGRATIONS.map((m) => ({
      id: m.id,
      grp: m.grp,
      descr: m.descr,
      status: byId.has(m.id) ? byId.get(m.id)?.status : 'pending',
      duration_ms: byId.has(m.id) ? byId.get(m.id)?.duration_ms : null,
      error: byId.has(m.id) ? byId.get(m.id)?.error : null,
      applied_at: byId.has(m.id) ? byId.get(m.id)?.applied_at : null,
    })),
    unknown: rows.filter((r) => !SCHEMA_MIGRATIONS.some((m) => m.id === String(r.id))).map((r) => String(r.id)),
  };
}
