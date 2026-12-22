"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
var SelfHealService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.SelfHealService = void 0;
const common_1 = require("@nestjs/common");
const config_1 = require("@nestjs/config");
const schedule_1 = require("@nestjs/schedule");
const typeorm_1 = require("@nestjs/typeorm");
const node_fs_1 = require("node:fs");
const node_path_1 = require("node:path");
const typeorm_2 = require("typeorm");
const schema_migrations_1 = require("../../database/migrations/schema-migrations");
const constants_1 = require("../../common/constants");
const order_entity_1 = require("../orders/entities/order.entity");
const orders_service_1 = require("../orders/orders.service");
const settlement_service_1 = require("../settlement/settlement.service");
const users_service_1 = require("../users/users.service");
const system_log_entity_1 = require("./entities/system-log.entity");
let SelfHealService = SelfHealService_1 = class SelfHealService {
    dataSource;
    config;
    users;
    orders;
    settlements;
    logs;
    logger = new common_1.Logger(SelfHealService_1.name);
    running = false;
    constructor(dataSource, config, users, orders, settlements, logs) {
        this.dataSource = dataSource;
        this.config = config;
        this.users = users;
        this.orders = orders;
        this.settlements = settlements;
        this.logs = logs;
    }
    async heal(trigger = 'auto') {
        if (this.running) {
            return { ok: false, checks: [{ name: 'guard', status: 'skipped', detail: '自愈正在进行中' }], at: new Date().toISOString() };
        }
        this.running = true;
        const checks = [];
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
        }
        finally {
            this.running = false;
        }
        const ok = checks.every((c) => c.status !== 'failed');
        const result = { ok, checks, at: new Date().toISOString() };
        await this.log(ok ? 'success' : 'partial', `自愈完成(${trigger})：${checks.filter((c) => c.status === 'fixed').length} 项修复`, JSON.stringify(checks), 'heal');
        if (this.config.get('app.env') !== 'test') {
            this.logger.log(`自愈[${trigger}] ${ok ? 'OK' : 'PARTIAL'} ${Date.now() - t0}ms`);
        }
        return result;
    }
    async checkDbConnectivity() {
        try {
            await this.dataSource.query('SELECT 1');
            return { name: 'db_connect', status: 'ok', detail: '数据库连通' };
        }
        catch (e) {
            return { name: 'db_connect', status: 'failed', detail: `数据库不可用：${e.message}` };
        }
    }
    async ensureTables() {
        const required = ['users', 'system_configs', 'certificates', 'workers', 'orders', 'companies', 'teams', 'settlements', 'reviews', 'system_logs'];
        try {
            const dbType = this.config.get('db.type');
            let existing = [];
            if (dbType === 'mysql') {
                const rows = await this.dataSource.query(`SELECT TABLE_NAME as name FROM information_schema.TABLES WHERE TABLE_SCHEMA = ?`, [this.config.get('db.database')]);
                existing = rows.map((r) => r.name);
            }
            else {
                const rows = await this.dataSource.query(`SELECT name FROM sqlite_master WHERE type='table'`);
                existing = rows.map((r) => r.name);
            }
            const missing = required.filter((t) => !existing.includes(t));
            if (missing.length === 0)
                return { name: 'tables', status: 'ok', detail: `${required.length} 张核心表齐全` };
            const sync = this.config.get('db.synchronize');
            return {
                name: 'tables',
                status: sync ? 'fixed' : 'failed',
                detail: sync ? `缺表 ${missing.join(',')}，已由 synchronize 补齐` : `缺表 ${missing.join(',')}，请执行 migration`,
            };
        }
        catch (e) {
            return { name: 'tables', status: 'failed', detail: `表结构检查失败：${e.message}` };
        }
    }
    async runSchemaMigrations() {
        try {
            const result = await (0, schema_migrations_1.runSchemaMigrations)(this.dataSource, {
                log: (m) => this.logger.log(m),
                error: (m) => this.logger.warn(m),
            });
            const detail = `迁移 applied ${result.applied} / present ${result.present} / failed ${result.failed}`;
            return { name: 'schema_migrations', status: result.failed ? 'failed' : result.applied ? 'fixed' : 'ok', detail };
        }
        catch (e) {
            return { name: 'schema_migrations', status: 'failed', detail: `迁移执行失败：${e.message}` };
        }
    }
    async ensureAdmin() {
        try {
            await this.users.ensureAdmin();
            return { name: 'admin', status: 'ok', detail: '管理员账号已就绪' };
        }
        catch (e) {
            return { name: 'admin', status: 'failed', detail: `管理员补齐失败：${e.message}` };
        }
    }
    async ensureSeedConfigs() {
        try {
            await this.users.ensureSeedConfigs();
            return { name: 'seed_configs', status: 'ok', detail: '种子配置已就绪' };
        }
        catch (e) {
            return { name: 'seed_configs', status: 'failed', detail: `种子配置补齐失败：${e.message}` };
        }
    }
    async ensureRuntimeSnapshot() {
        try {
            const path = (0, node_path_1.resolve)('./data/runtime-config.json');
            if ((0, node_fs_1.existsSync)(path))
                return { name: 'runtime_snapshot', status: 'ok', detail: '快照已存在' };
            const keys = ['commission_rate', 'lbs_fence_radius_m', 'lbs_default_radius_m', 'max_concurrent_orders', 'retention_days', 'insurance_enabled', 'leader_commission_rate', 'order_auto_confirm_hours', 'lead_ttl_hours'];
            const snapshot = {};
            for (const key of keys)
                snapshot[key] = await this.users.getConfig(key);
            (0, node_fs_1.mkdirSync)((0, node_path_1.dirname)(path), { recursive: true });
            (0, node_fs_1.writeFileSync)(path, JSON.stringify({ generatedAt: new Date().toISOString(), source: 'db', values: snapshot }, null, 2), 'utf8');
            return { name: 'runtime_snapshot', status: 'fixed', detail: '磁盘快照缺失，已从 DB 回写' };
        }
        catch (e) {
            return { name: 'runtime_snapshot', status: 'failed', detail: `快照回写失败：${e.message}` };
        }
    }
    async expireDirectOrders() {
        try {
            const rows = await this.orders.expireDirectOrders();
            const ok = rows.filter((r) => r.ok);
            const failed = rows.filter((r) => !r.ok);
            for (const r of failed) {
                await this.log('warning', `指定单超时处理失败：order=${r.orderId}`, r.message || '', 'order');
            }
            if (!rows.length)
                return { name: 'direct_timeouts', status: 'ok', detail: '无超时指定单' };
            if (failed.length && !ok.length) {
                return { name: 'direct_timeouts', status: 'failed', detail: `${failed.length} 笔处理失败` };
            }
            return {
                name: 'direct_timeouts',
                status: 'fixed',
                detail: `${ok.length} 笔指定单超时已处理${failed.length ? `，${failed.length} 笔失败下次补` : ''}`,
            };
        }
        catch (e) {
            return { name: 'direct_timeouts', status: 'failed', detail: e.message };
        }
    }
    async expireLeads() {
        try {
            const rows = await this.orders.expireLeads();
            for (const row of rows) {
                if (!row.ok) {
                    await this.log('warning', `需求 ${row.orderNo} 过期下架失败`, row.message || '', 'recover');
                    continue;
                }
                await this.log(row.wasPaid ? 'warning' : 'success', `需求 ${row.orderNo} 已过期下架`, row.wasPaid ? '已支付/托管资金需退款复核' : '', 'recover');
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
        }
        catch (e) {
            return { name: 'expired_leads', status: 'failed', detail: `需求过期下架失败：${e.message}` };
        }
    }
    async recoverStuckOrders() {
        try {
            const cutoff = new Date(Date.now() - 24 * 60 * 60 * 1000);
            const stuck = await this.dataSource
                .getRepository(order_entity_1.Order)
                .createQueryBuilder('o')
                .where('o.status IN (:...st)', { st: [constants_1.OrderStatus.PAID, constants_1.OrderStatus.MATCHING] })
                .andWhere('o.createdAt < :cutoff', { cutoff })
                .getMany();
            if (stuck.length === 0)
                return { name: 'stuck_orders', status: 'ok', detail: '无超时卡单' };
            await this.log('warning', `检测到 ${stuck.length} 笔超 24h 未匹配订单`, stuck.slice(0, 20).map((o) => o.orderNo).join(','), 'recover');
            return { name: 'stuck_orders', status: 'fixed', detail: `${stuck.length} 笔卡单已记录待运营处理` };
        }
        catch (e) {
            return { name: 'stuck_orders', status: 'failed', detail: `卡单检测失败：${e.message}` };
        }
    }
    async autoConfirmAcceptance() {
        try {
            const hours = Number((await this.users.getConfig('order_auto_confirm_hours', '24')) ?? 24);
            const results = await this.orders.autoConfirmAcceptance(hours);
            const ok = results.filter((r) => r.ok);
            for (const r of ok) {
                try {
                    await this.settlements.settleOrder(r.orderId);
                }
                catch (e) {
                    await this.log('warning', `超时确认订单 ${r.orderId} 结算失败`, e.message, 'order');
                }
            }
            if (ok.length)
                await this.log('success', `超时自动确认 ${ok.length} 笔订单`, ok.map((r) => r.orderId).join(','), 'order');
            let recovered = 0;
            const completed = await this.orders.listCompletedForSettlement();
            for (const order of completed) {
                try {
                    if ((await this.settlements.byOrder(order.id)).length)
                        continue;
                    await this.settlements.settleOrder(order.id);
                    recovered += 1;
                }
                catch (e) {
                    await this.log('warning', `已完成订单 ${order.id} 补建结算流水失败`, e.message, 'order');
                }
            }
            if (recovered)
                await this.log('success', `补建 ${recovered} 笔已完成订单结算流水`, '', 'order');
            const failed = results.filter((r) => !r.ok);
            const fixed = ok.length + recovered > 0;
            return {
                name: 'auto_acceptance',
                status: failed.length || fixed ? 'fixed' : 'ok',
                detail: fixed
                    ? `${ok.length} 笔超时确认 / ${recovered} 笔结算补漏已处理`
                    : '无待验收超时订单，结算流水完整',
            };
        }
        catch (e) {
            return { name: 'auto_acceptance', status: 'failed', detail: `超时自动确认失败：${e.message}` };
        }
    }
    async resetStaleWorkers() {
        try {
            const cutoff = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
            const result = await this.dataSource
                .createQueryBuilder()
                .update('workers')
                .set({ status: constants_1.WorkerStatus.RESTING })
                .where('status = :online', { online: constants_1.WorkerStatus.ONLINE })
                .andWhere('(locationUpdatedAt IS NULL OR locationUpdatedAt < :cutoff)', { cutoff })
                .execute();
            const n = result.affected ?? 0;
            return { name: 'stale_workers', status: n ? 'fixed' : 'ok', detail: n ? `${n} 名僵尸接单师傅已置休息` : '无僵尸接单状态' };
        }
        catch (e) {
            return { name: 'stale_workers', status: 'failed', detail: `僵尸师傅处理失败：${e.message}` };
        }
    }
    async scheduledHeal() {
        const min = this.config.get('system.selfHealIntervalMin') ?? 30;
        if (min !== 30)
            return;
        await this.heal('cron');
    }
    async log(status, message, detail, kind = 'heal') {
        try {
            await this.logs.save(this.logs.create({ kind, status, message: message.slice(0, 255), detail }));
        }
        catch (e) {
            this.logger.warn(`系统日志写入失败：${e.message}`);
        }
    }
    async getLogs(limit = 50, kind) {
        const qb = this.logs.createQueryBuilder('l').orderBy('l.createdAt', 'DESC').take(Math.min(limit, 200));
        if (kind)
            qb.where('l.kind = :kind', { kind });
        return qb.getMany();
    }
    async lastHeal() {
        const row = await this.logs.findOne({ where: { kind: 'heal' }, order: { createdAt: 'DESC' } });
        return row ?? null;
    }
};
exports.SelfHealService = SelfHealService;
__decorate([
    (0, schedule_1.Cron)(schedule_1.CronExpression.EVERY_30_MINUTES),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", Promise)
], SelfHealService.prototype, "scheduledHeal", null);
exports.SelfHealService = SelfHealService = SelfHealService_1 = __decorate([
    (0, common_1.Injectable)(),
    __param(5, (0, typeorm_1.InjectRepository)(system_log_entity_1.SystemLog)),
    __metadata("design:paramtypes", [typeorm_2.DataSource,
        config_1.ConfigService,
        users_service_1.UsersService,
        orders_service_1.OrdersService,
        settlement_service_1.SettlementService,
        typeorm_2.Repository])
], SelfHealService);
//# sourceMappingURL=self-heal.service.js.map