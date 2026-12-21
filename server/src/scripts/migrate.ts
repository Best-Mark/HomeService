/**
 * 迁移 CLI：
 *   npm run migrate           # 执行全部待应用迁移（幂等，失败项下次重试）
 *   npm run migrate status    # 查看当前迁移状态（已应用/待应用/失败）
 *
 * 与应用内自愈（SelfHealService）共用 schema-migrations 模块。
 * CLI 一律不触发 TypeORM synchronize（只跑登记在案的迁移），避免误改结构。
 */
import 'reflect-metadata';
import { DataSource } from 'typeorm';
import configuration from '../config/configuration';
import { buildDataSourceOptions } from '../database/data-source.factory';
import { migrationStatus, runSchemaMigrations } from '../database/migrations/schema-migrations';

async function main() {
  const cmd = (process.argv[2] || 'up').replace(/^--/, '');
  const dbCfg = (configuration() as any).db;

  const dataSource = new DataSource(
    buildDataSourceOptions({ ...dbCfg, synchronize: false, retryAttempts: 1 } as any),
  );
  await dataSource.initialize();

  try {
    if (cmd === 'status') {
      const st = await migrationStatus(dataSource);
      console.log(`迁移总数 ${st.total}，待应用/失败 ${st.pending.length}，未知登记 ${st.unknown.length}`);
      for (const r of st.records) {
        const mark = r.status === 'applied' ? '✅' : r.status === 'present' ? '· ' : r.status === 'failed' ? '❌' : '⏳';
        console.log(`  ${mark} ${r.id}  [${r.status}]  ${r.descr}${r.error ? `  ← ${r.error}` : ''}`);
      }
      if (st.unknown.length) console.log(`  ⚠ 库中存在未知迁移记录：${st.unknown.join(', ')}`);
      return;
    }

    if (cmd !== 'up') {
      console.error(`未知命令：${cmd}（可用：up / status）`);
      process.exitCode = 1;
      return;
    }

    console.log('▶ 执行数据库结构迁移…');
    const result = await runSchemaMigrations(dataSource);
    console.log(
      `迁移完成：applied ${result.applied}，present ${result.present}，failed ${result.failed}（历史已登记 ${result.known}）`,
    );
    if (result.failed > 0) process.exitCode = 1;
  } finally {
    await dataSource.destroy();
  }
}

main().catch((e) => {
  console.error(`迁移执行异常：${(e as Error).message}`);
  process.exit(1);
});
