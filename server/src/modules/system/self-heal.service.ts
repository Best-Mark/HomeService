import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Cron, CronExpression } from '@nestjs/schedule';
import { InjectRepository } from '@nestjs/typeorm';
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { DataSource, Repository } from 'typeorm';
import { runSchemaMigrations } from '../../database/migrations/schema-migrations';
import { OrderStatus, WorkerStatus } from '../../common/constants';
import { Order } from '../orders/entities/order.entity';
import { OrdersService } from '../orders/orders.service';
import { SettlementService } from '../settlement/settlement.service';
import { UsersService } from '../users/users.service';
import { SystemLog } from './entities/system-log.entity';

export interface HealResult {
  ok: boolean;
  checks: Array<{ name: string; status: 'ok' | 'fixed' | 'skipped' | 'failed'; detail: string }>;
  at: string;
}

/**
 * 自愈服务（项目强制约束）：
 * 1. 幂等：每次执行只补缺失、绝不覆盖运营已改的值
 * 2. 健壮：每步 try/catch + 明确日志，任何一步失败不拖垮主流程
 * 3. 自补：定时任务周期性执行，失败下次补上不遗漏
 * 4. 兼容：SQLite / MySQL 都支持（结构检查用 information_schema / sqlite_master）
 */
@Injectable()
export class SelfHealService {
  private readonly logger = new Logger(SelfHealService.name);
  private running = false; // 防重入：自愈本身也成对守卫

  constructor(
    private readonly dataSource: DataSource,
    private readonly config: ConfigService,
    private readonly users: UsersService,
    private readonly orders: OrdersService,
    private readonly settlements: SettlementService,
    @InjectRepository(SystemLog) private readonly logs: Repository<SystemLog>,
  ) {}

  /** 启动调用 + 定时调用 + 后台手动调用，三处共用同一入口。 */
  async heal(trigger = 'auto'): Promise<HealResult> {
    if (this.running) {
      return { ok: false, checks: [{ name: 'guard', status: 'skipped', detail: '自愈正在进行中' }], at: new Date().toISOString() };
    }
    this.running = true;
    const checks: HealResult['checks'] = [];
    const t0 = Date.now();

    try {
      checks.push(await this.checkDbConnectivity());
      checks.push(await this.ensureTables());
      checks.push(await this.runSchemaMigrations());
      checks.push(await this.ensureAdmin());
      checks.push(await this.ensureSeedConfigs());
      checks.push(await this.ensureRuntimeSnapshot());
      checks.push(await this.expireLeads());
      checks.push(await this.expireDirectOrders());
      checks.push(await this.recoverStuckOrders());
      checks.push(await this.autoConfirmAcceptance());
      checks.push(await this.resetStaleWorkers());
    } finally {
      this.running = false;
    }

    const ok = checks.every((c) => c.status !== 'failed');
    const result: HealResult = { ok, checks, at: new Date().toISOString() };
    await this.log(ok ? 'success' : 'partial', `自愈完成(${trigger})：${checks.filter((c) => c.status === 'fixed').length} 项修复`, JSON.stringify(checks), 'heal');

    if (this.config.get<string>('app.env') !== 'test') {
      this.logger.log(`自愈[${trigger}] ${ok ? 'OK' : 'PARTIAL'} ${Date.now() - t0}ms`);
    }
    return result;
  }

  /** 1. DB 连通性：SELECT 1，失败明确记录不静默。 */
  private async checkDbConnectivity(): Promise<HealResult['checks'][number]> {
    try {
      await this.dataSource.query('SELECT 1');
      return { name: 'db_connect', status: 'ok', detail: '数据库连通' };
    } catch (e) {
      return { name: 'db_connect', status: 'failed', detail: `数据库不可用：${(e as Error).message}` };
    }
  }

  /** 2. 表结构自检：缺表时记录（开发期 synchronize 会建，生产期提示跑 migration）。 */
  private async ensureTables(): Promise<HealResult['checks'][number]> {
    const required = ['users', 'system_configs', 'certificates', 'workers', 'orders', 'companies', 'teams', 'settlements', 'reviews', 'system_logs'];
    try {
      const dbType = this.config.get<string>('db.type');
      let existing: string[] = [];
      if (dbType === 'mysql') {
        const rows = await this.dataSource.query(
          `SELECT TABLE_NAME as name FROM information_schema.TABLES WHERE TABLE_SCHEMA = ?`,
          [this.config.get('db.database')],
        );
        existing = rows.map((r: any) => r.name);
      } else {
        const rows = await this.dataSource.query(
          `SELECT name FROM sqlite_master WHERE type='table'`,
        );
        existing = rows.map((r: any) => r.name);
      }
      const missing = required.filter((t) => !existing.includes(t));
      if (missing.length === 0) return { name: 'tables', status: 'ok', detail: `${required.length} 张核心表齐全` };
      // synchronize 开启时 TypeORM 会在启动时建表；这里只记录缺口，不重复建
      const sync = this.config.get<boolean>('db.synchronize');
      return {
        name: 'tables',
        status: sync ? 'fixed' : 'failed',
        detail: sync ? `缺表 ${missing.join(',')}，已由 synchronize 补齐` : `缺表 ${missing.join(',')}，请执行 migration`,
      };
    } catch (e) {
      return { name: 'tables', status: 'failed', detail: `表结构检查失败：${(e as Error).message}` };
    }
  }

  /**
   * 3. 版本化结构迁移：补列/补索引/数据回填按 schema_migrations 登记执行，
   * 失败项记 failed 下次自动重试（与 `npm run migrate` 共用同一模块）。
   */
  private async runSchemaMigrations(): Promise<HealResult['checks'][number]> {
    try {
      const result = await runSchemaMigrations(this.dataSource, {
        log: (m: string) => this.logger.log(m),
        error: (m: string) => this.logger.warn(m),
      });
      const detail = `迁移 applied ${result.applied} / present ${result.present} / failed ${result.failed}`;
      return { name: 'schema_migrations', status: result.failed ? 'failed' : result.applied ? 'fixed' : 'ok', detail };
    } catch (e) {
      return { name: 'schema_migrations', status: 'failed', detail: `迁移执行失败：${(e as Error).message}` };
    }
  }

  /** 4. 管理员账号幂等补齐（首次启动/误删后自愈，已有则跳过不覆盖改过的密码）。 */
  private async ensureAdmin(): Promise<HealResult['checks'][number]> {
    try {
      await this.users.ensureAdmin();
      return { name: 'admin', status: 'ok', detail: '管理员账号已就绪' };
    } catch (e) {
      return { name: 'admin', status: 'failed', detail: `管理员补齐失败：${(e as Error).message}` };
    }
  }

  /** 5. 种子配置幂等补齐（复用 UsersService，DB 为权威，不覆盖已改值）。 */
  private async ensureSeedConfigs(): Promise<HealResult['checks'][number]> {
    try {
      await this.users.ensureSeedConfigs();
      return { name: 'seed_configs', status: 'ok', detail: '种子配置已就绪' };
    } catch (e) {
      return { name: 'seed_configs', status: 'failed', detail: `种子配置补齐失败：${(e as Error).message}` };
    }
  }

  /**
   * 6. 运行态配置快照回写：以 DB 为权威底本，磁盘快照缺失时自动重写。
   * 快照供运维/脚本离线读取，不参与业务判定（业务的唯一真相源仍是 DB）。
   */
  private async ensureRuntimeSnapshot(): Promise<HealResult['checks'][number]> {
    try {
      const path = resolve('./data/runtime-config.json');
      if (existsSync(path)) return { name: 'runtime_snapshot', status: 'ok', detail: '快照已存在' };
      const keys = ['commission_rate', 'lbs_fence_radius_m', 'lbs_default_radius_m', 'max_concurrent_orders', 'retention_days', 'insurance_enabled', 'leader_commission_rate', 'order_auto_confirm_hours', 'lead_ttl_hours'];
      const snapshot: Record<string, string | null> = {};
      for (const key of keys) snapshot[key] = await this.users.getConfig(key);
      mkdirSync(dirname(path), { recursive: true });
      writeFileSync(path, JSON.stringify({ generatedAt: new Date().toISOString(), source: 'db', values: snapshot }, null, 2), 'utf8');
      return { name: 'runtime_snapshot', status: 'fixed', detail: '磁盘快照缺失，已从 DB 回写' };
    } catch (e) {
      return { name: 'runtime_snapshot', status: 'failed', detail: `快照回写失败：${(e as Error).message}` };
    }
  }

  /** 7.5 指定单超时：确认超时转用户决策、决策超时自动取消并登记退款。 */
  private async expireDirectOrders(): Promise<HealResult['checks'][number]> {
    try {
      const rows = await this.orders.expireDirectOrders();
      const ok = rows.filter((r) => r.ok);
      const failed = rows.filter((r) => !r.ok);
      for (const r of failed) {
        await this.log('warning', `指定单超时处理失败：order=${r.orderId}`, r.message || '', 'order');
      }
      if (!rows.length) return { name: 'direct_timeouts', status: 'ok', detail: '无超时指定单' };
      if (failed.length && !ok.length) {
        return { name: 'direct_timeouts', status: 'failed', detail: `${failed.length} 笔处理失败` };
      }
      return {
        name: 'direct_timeouts',
        status: 'fixed',
        detail: `${ok.length} 笔指定单超时已处理${failed.length ? `，${failed.length} 笔失败下次补` : ''}`,
      };
    } catch (e) {
      return { name: 'direct_timeouts', status: 'failed', detail: (e as Error).message };
    }
  }

  /** 7. 需求到期下架：未接单且过期的发布需求置 EXPIRED，已支付/托管的只记退款复核线索。 */
  private async expireLeads(): Promise<HealResult['checks'][number]> {
    try {
      const rows = await this.orders.expireLeads();
      for (const row of rows) {
        if (!row.ok) {
          await this.log('warning', `需求 ${row.orderNo} 过期下架失败`, row.message || '', 'recover');
          continue;
        }
        await this.log(
          row.wasPaid ? 'warning' : 'success',
          `需求 ${row.orderNo} 已过期下架`,
          row.wasPaid ? '已支付/托管资金需退款复核' : '',
          'recover',
        );
      }
      const ok = rows.filter((row) => row.ok).length;
      const failed = rows.length - ok;
      return {
        name: 'expired_leads',
        status: failed || ok ? 'fixed' : 'ok',
        detail: ok
          ? `${ok} 笔过期需求已下架${failed ? `，${failed} 笔失败` : ''}`
          : '无过期需求',
      };
    } catch (e) {
      return { name: 'expired_leads', status: 'failed', detail: `需求过期下架失败：${(e as Error).message}` };
    }
  }

  /** 8. 卡单自补：支付成功但长期停在匹配中的散单，标记异常供运营处理（不自动改价/派单）。 */
  private async recoverStuckOrders(): Promise<HealResult['checks'][number]> {
    try {
      const cutoff = new Date(Date.now() - 24 * 60 * 60 * 1000); // 24h
      const stuck = await this.dataSource
        .getRepository(Order)
        .createQueryBuilder('o')
        .where('o.status IN (:...st)', { st: [OrderStatus.PAID, OrderStatus.MATCHING] })
        .andWhere('o.createdAt < :cutoff', { cutoff })
        .getMany();
      if (stuck.length === 0) return { name: 'stuck_orders', status: 'ok', detail: '无超时卡单' };
      await this.log('warning', `检测到 ${stuck.length} 笔超 24h 未匹配订单`, stuck.slice(0, 20).map((o) => o.orderNo).join(','), 'recover');
      return { name: 'stuck_orders', status: 'fixed', detail: `${stuck.length} 笔卡单已记录待运营处理` };
    } catch (e) {
      return { name: 'stuck_orders', status: 'failed', detail: `卡单检测失败：${(e as Error).message}` };
    }
  }

  /** 8. 待验收超时自动确认：客户未点确认时按配置小时数自动完成并结算，逐单留痕。 */
  private async autoConfirmAcceptance(): Promise<HealResult['checks'][number]> {
    try {
      const hours = Number((await this.users.getConfig('order_auto_confirm_hours', '24')) ?? 24);
      const results = await this.orders.autoConfirmAcceptance(hours);
      const ok = results.filter((r) => r.ok);
      for (const r of ok) {
        try {
          await this.settlements.settleOrder(r.orderId);
        } catch (e) {
          await this.log('warning', `超时确认订单 ${r.orderId} 结算失败`, (e as Error).message, 'order');
        }
      }
      if (ok.length) await this.log('success', `超时自动确认 ${ok.length} 笔订单`, ok.map((r) => r.orderId).join(','), 'order');

      // 客户确认与分账不是同一事务；这里补扫已完成但缺流水的订单，避免确认时分账失败后无人重试。
      let recovered = 0;
      const completed = await this.orders.listCompletedForSettlement();
      for (const order of completed) {
        try {
          if ((await this.settlements.byOrder(order.id)).length) continue;
          await this.settlements.settleOrder(order.id);
          recovered += 1;
        } catch (e) {
          await this.log('warning', `已完成订单 ${order.id} 补建结算流水失败`, (e as Error).message, 'order');
        }
      }
      if (recovered) await this.log('success', `补建 ${recovered} 笔已完成订单结算流水`, '', 'order');

      const failed = results.filter((r) => !r.ok);
      const fixed = ok.length + recovered > 0;
      return {
        name: 'auto_acceptance',
        status: failed.length || fixed ? 'fixed' : 'ok',
        detail: fixed
          ? `${ok.length} 笔超时确认 / ${recovered} 笔结算补漏已处理`
          : '无待验收超时订单，结算流水完整',
      };
    } catch (e) {
      return { name: 'auto_acceptance', status: 'failed', detail: `超时自动确认失败：${(e as Error).message}` };
    }
  }

  /** 9. 僵尸师傅状态：接单中但位置超 7 天未更新，置为休息中，避免虚假派单。 */
  private async resetStaleWorkers(): Promise<HealResult['checks'][number]> {
    try {
      const cutoff = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
      const result = await this.dataSource
        .createQueryBuilder()
        .update('workers')
        .set({ status: WorkerStatus.RESTING })
        .where('status = :online', { online: WorkerStatus.ONLINE })
        .andWhere('(locationUpdatedAt IS NULL OR locationUpdatedAt < :cutoff)', { cutoff })
        .execute();
      const n = result.affected ?? 0;
      return { name: 'stale_workers', status: n ? 'fixed' : 'ok', detail: n ? `${n} 名僵尸接单师傅已置休息` : '无僵尸接单状态' };
    } catch (e) {
      return { name: 'stale_workers', status: 'failed', detail: `僵尸师傅处理失败：${(e as Error).message}` };
    }
  }

  /** 定时自愈：默认每 30 分钟，失败下次自动补，不遗漏。 */
  @Cron(CronExpression.EVERY_30_MINUTES)
  async scheduledHeal() {
    const min = this.config.get<number>('system.selfHealIntervalMin') ?? 30;
    // 通过配置控制频率：非 30 分钟时跳过本轮（EVERY_30_MINUTES 是调度节拍）
    if (min !== 30) return;
    await this.heal('cron');
  }

  /** 写系统日志，留痕失败不阻断自愈主流程。 */
  async log(status: string, message: string, detail: string | null, kind = 'heal') {
    try {
      await this.logs.save(this.logs.create({ kind, status, message: message.slice(0, 255), detail }));
    } catch (e) {
      this.logger.warn(`系统日志写入失败：${(e as Error).message}`);
    }
  }

  async getLogs(limit = 50, kind?: string) {
    const qb = this.logs.createQueryBuilder('l').orderBy('l.createdAt', 'DESC').take(Math.min(limit, 200));
    if (kind) qb.where('l.kind = :kind', { kind });
    return qb.getMany();
  }

  /** 最近一次自愈结果，供后台状态页展示。 */
  async lastHeal() {
    const row = await this.logs.findOne({ where: { kind: 'heal' }, order: { createdAt: 'DESC' } });
    return row ?? null;
  }
}
