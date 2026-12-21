"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.SCHEMA_MIGRATIONS = exports.addIndexIfMissing = exports.addColumnIfMissing = exports.MIGRATIONS_TABLE = void 0;
exports.columnExists = columnExists;
exports.indexExists = indexExists;
exports.migrationCtx = migrationCtx;
exports.runSchemaMigrations = runSchemaMigrations;
exports.migrationStatus = migrationStatus;
exports.MIGRATIONS_TABLE = 'schema_migrations';
const isIgnorable = (e) => {
    const errno = e?.errno ?? e?.original?.errno;
    if ([1060, 1061, 1091].includes(Number(errno)))
        return true;
    const msg = String(e?.message || '');
    return /duplicate column name|already exists/i.test(msg);
};
async function columnExists(ctx, table, column) {
    if (ctx.isMysql) {
        const rows = await ctx.dataSource.query('SELECT COUNT(*) AS cnt FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = ? AND TABLE_NAME = ? AND COLUMN_NAME = ?', [ctx.database, table, column]);
        return Number(rows?.[0]?.cnt ?? 0) > 0;
    }
    const rows = await ctx.dataSource.query(`PRAGMA table_info("${table}")`);
    return (rows || []).some((r) => String(r.name) === column);
}
async function indexExists(ctx, table, indexName) {
    if (ctx.isMysql) {
        const rows = await ctx.dataSource.query('SELECT COUNT(*) AS cnt FROM information_schema.statistics WHERE TABLE_SCHEMA = ? AND TABLE_NAME = ? AND INDEX_NAME = ?', [ctx.database, table, indexName]);
        return Number(rows?.[0]?.cnt ?? 0) > 0;
    }
    const rows = await ctx.dataSource.query(`SELECT name FROM sqlite_master WHERE type = 'index' AND tbl_name = ? AND name = ?`, [table, indexName]);
    return (rows || []).length > 0;
}
const addColumnIfMissing = (table, column, sql) => async (ctx) => {
    try {
        if (await columnExists(ctx, table, column))
            return { changed: false };
        await ctx.dataSource.query(sql);
        return { changed: true };
    }
    catch (e) {
        if (isIgnorable(e))
            return { changed: false };
        throw e;
    }
};
exports.addColumnIfMissing = addColumnIfMissing;
const addIndexIfMissing = (table, indexName, columns, opts = {}) => async (ctx) => {
    try {
        if (await indexExists(ctx, table, indexName))
            return { changed: false };
        const kind = opts.unique ? 'UNIQUE INDEX' : 'INDEX';
        await ctx.dataSource.query(`CREATE ${kind} ${indexName} ON ${table} (${columns.join(', ')})`);
        return { changed: true };
    }
    catch (e) {
        if (isIgnorable(e))
            return { changed: false };
        throw e;
    }
};
exports.addIndexIfMissing = addIndexIfMissing;
exports.SCHEMA_MIGRATIONS = [
    {
        id: 'orders.index.idx_orders_status_created',
        grp: 'orders',
        descr: '订单状态+创建时间复合索引（列表分页、超时关单扫描）',
        run: (0, exports.addIndexIfMissing)('orders', 'idx_orders_status_created', ['status', 'createdAt']),
    },
    {
        id: 'orders.index.idx_orders_customer_status',
        grp: 'orders',
        descr: '用户订单列表复合索引（customerId + status）',
        run: (0, exports.addIndexIfMissing)('orders', 'idx_orders_customer_status', ['customerId', 'status']),
    },
    {
        id: 'orders.index.idx_orders_worker_status',
        grp: 'orders',
        descr: '师傅接单列表复合索引（workerId + status）',
        run: (0, exports.addIndexIfMissing)('orders', 'idx_orders_worker_status', ['workerId', 'status']),
    },
    {
        id: 'workers.index.idx_workers_status_loc',
        grp: 'workers',
        descr: 'LBS 派单与僵尸接单检查索引（status + locationUpdatedAt）',
        run: (0, exports.addIndexIfMissing)('workers', 'idx_workers_status_loc', ['status', 'locationUpdatedAt']),
    },
    {
        id: 'system_logs.index.idx_system_logs_kind_created',
        grp: 'system_logs',
        descr: '系统日志按类型+时间倒序查询索引',
        run: (0, exports.addIndexIfMissing)('system_logs', 'idx_system_logs_kind_created', ['kind', 'createdAt']),
    },
];
function migrationCtx(dataSource) {
    const type = String(dataSource.options.type || '');
    const isMysql = type === 'mysql' || type === 'mariadb';
    const database = isMysql ? String(dataSource.options.database || '') || null : null;
    return { dataSource, database, isMysql };
}
async function ensureRegistryTable(dataSource) {
    await dataSource.query(`
    CREATE TABLE IF NOT EXISTS ${exports.MIGRATIONS_TABLE} (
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
async function record(dataSource, ctx, mig, status, durationMs, error) {
    const params = [mig.id, mig.grp || '', mig.descr || '', status, durationMs, error || null, new Date().toISOString()];
    if (ctx.isMysql) {
        await dataSource.query(`INSERT INTO ${exports.MIGRATIONS_TABLE} (id, grp, descr, status, duration_ms, error, applied_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE grp = VALUES(grp), descr = VALUES(descr), status = VALUES(status),
         duration_ms = VALUES(duration_ms), error = VALUES(error), applied_at = VALUES(applied_at)`, params);
    }
    else {
        await dataSource.query(`INSERT INTO ${exports.MIGRATIONS_TABLE} (id, grp, descr, status, duration_ms, error, applied_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT(id) DO UPDATE SET grp = excluded.grp, descr = excluded.descr, status = excluded.status,
         duration_ms = excluded.duration_ms, error = excluded.error, applied_at = excluded.applied_at`, params);
    }
}
async function readRegistry(dataSource) {
    const rows = await dataSource.query(`SELECT id, grp, descr, status, duration_ms, error, applied_at FROM ${exports.MIGRATIONS_TABLE}`);
    return rows || [];
}
async function runSchemaMigrations(dataSource, logger = console) {
    await ensureRegistryTable(dataSource);
    const ctx = migrationCtx(dataSource);
    const existing = await readRegistry(dataSource);
    const done = new Set(existing.filter((r) => r.status === 'applied' || r.status === 'present').map((r) => String(r.id)));
    let applied = 0;
    let present = 0;
    const failures = [];
    for (const mig of exports.SCHEMA_MIGRATIONS) {
        if (done.has(mig.id))
            continue;
        const t0 = Date.now();
        try {
            const res = (await mig.run(ctx)) || { changed: false };
            const status = res.changed ? 'applied' : 'present';
            await record(dataSource, ctx, mig, status, Date.now() - t0, null);
            if (status === 'applied') {
                applied += 1;
                logger.log(`  ✅ 迁移 ${mig.id}（${mig.descr}）`);
            }
            else {
                present += 1;
                logger.log(`  · 迁移 ${mig.id} 结构已存在，补登记`);
            }
        }
        catch (e) {
            const ms = Date.now() - t0;
            const message = e.message;
            failures.push({ id: mig.id, message });
            try {
                await record(dataSource, ctx, mig, 'failed', ms, message);
            }
            catch {
            }
            logger.error(`  ❌ 迁移 ${mig.id} 失败（下次启动会自动重试）: ${message}`);
        }
    }
    return { applied, present, failed: failures.length, known: done.size, failures };
}
async function migrationStatus(dataSource) {
    await ensureRegistryTable(dataSource);
    const rows = await readRegistry(dataSource);
    const byId = new Map(rows.map((r) => [String(r.id), r]));
    return {
        total: exports.SCHEMA_MIGRATIONS.length,
        pending: exports.SCHEMA_MIGRATIONS.filter((m) => !byId.has(m.id) || byId.get(m.id)?.status === 'failed').map((m) => m.id),
        records: exports.SCHEMA_MIGRATIONS.map((m) => ({
            id: m.id,
            grp: m.grp,
            descr: m.descr,
            status: byId.has(m.id) ? byId.get(m.id)?.status : 'pending',
            duration_ms: byId.has(m.id) ? byId.get(m.id)?.duration_ms : null,
            error: byId.has(m.id) ? byId.get(m.id)?.error : null,
            applied_at: byId.has(m.id) ? byId.get(m.id)?.applied_at : null,
        })),
        unknown: rows.filter((r) => !exports.SCHEMA_MIGRATIONS.some((m) => m.id === String(r.id))).map((r) => String(r.id)),
    };
}
//# sourceMappingURL=schema-migrations.js.map