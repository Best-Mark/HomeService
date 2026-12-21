"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
require("reflect-metadata");
const typeorm_1 = require("typeorm");
const configuration_1 = __importDefault(require("../config/configuration"));
const data_source_factory_1 = require("../database/data-source.factory");
const schema_migrations_1 = require("../database/migrations/schema-migrations");
async function main() {
    const cmd = (process.argv[2] || 'up').replace(/^--/, '');
    const dbCfg = (0, configuration_1.default)().db;
    const dataSource = new typeorm_1.DataSource((0, data_source_factory_1.buildDataSourceOptions)({ ...dbCfg, synchronize: false, retryAttempts: 1 }));
    await dataSource.initialize();
    try {
        if (cmd === 'status') {
            const st = await (0, schema_migrations_1.migrationStatus)(dataSource);
            console.log(`迁移总数 ${st.total}，待应用/失败 ${st.pending.length}，未知登记 ${st.unknown.length}`);
            for (const r of st.records) {
                const mark = r.status === 'applied' ? '✅' : r.status === 'present' ? '· ' : r.status === 'failed' ? '❌' : '⏳';
                console.log(`  ${mark} ${r.id}  [${r.status}]  ${r.descr}${r.error ? `  ← ${r.error}` : ''}`);
            }
            if (st.unknown.length)
                console.log(`  ⚠ 库中存在未知迁移记录：${st.unknown.join(', ')}`);
            return;
        }
        if (cmd !== 'up') {
            console.error(`未知命令：${cmd}（可用：up / status）`);
            process.exitCode = 1;
            return;
        }
        console.log('▶ 执行数据库结构迁移…');
        const result = await (0, schema_migrations_1.runSchemaMigrations)(dataSource);
        console.log(`迁移完成：applied ${result.applied}，present ${result.present}，failed ${result.failed}（历史已登记 ${result.known}）`);
        if (result.failed > 0)
            process.exitCode = 1;
    }
    finally {
        await dataSource.destroy();
    }
}
main().catch((e) => {
    console.error(`迁移执行异常：${e.message}`);
    process.exit(1);
});
//# sourceMappingURL=migrate.js.map