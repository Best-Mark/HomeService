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
var SettlementService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.SettlementService = void 0;
const common_1 = require("@nestjs/common");
const config_1 = require("@nestjs/config");
const typeorm_1 = require("@nestjs/typeorm");
const typeorm_2 = require("typeorm");
const constants_1 = require("../../common/constants");
const biz_exception_1 = require("../../common/responses/biz.exception");
const id_1 = require("../../common/utils/id");
const team_entity_1 = require("../teams/entities/team.entity");
const users_service_1 = require("../users/users.service");
const order_entity_1 = require("../orders/entities/order.entity");
const settlement_entity_1 = require("./entities/settlement.entity");
let SettlementService = SettlementService_1 = class SettlementService {
    settlements;
    orders;
    teams;
    dataSource;
    users;
    config;
    logger = new common_1.Logger(SettlementService_1.name);
    constructor(settlements, orders, teams, dataSource, users, config) {
        this.settlements = settlements;
        this.orders = orders;
        this.teams = teams;
        this.dataSource = dataSource;
        this.users = users;
        this.config = config;
    }
    async settleOrder(orderId) {
        const existing = await this.settlements.findOne({ where: { orderId } });
        if (existing)
            return { reused: true, settlements: await this.byOrder(orderId) };
        const order = await this.orders.findOne({ where: { id: orderId } });
        if (!order)
            throw new biz_exception_1.BizException('订单不存在', biz_exception_1.BizCode.NOT_FOUND);
        if (order.status < constants_1.OrderStatus.COMPLETED) {
            throw new biz_exception_1.BizException('订单未完成验收，不能分账', biz_exception_1.BizCode.SETTLE_FAILED);
        }
        const commissionRate = Number((await this.users.getConfig('commission_rate', '10')) ?? 10);
        const total = Number(order.amount);
        const commission = Math.round(total * commissionRate) / 100;
        return this.dataSource.manager.transaction(async (manager) => {
            const rows = [];
            if (order.type === 1 || !order.teamId) {
                if (!order.workerId)
                    throw new biz_exception_1.BizException('订单未绑定师傅', biz_exception_1.BizCode.SETTLE_FAILED);
                rows.push(manager.create(settlement_entity_1.Settlement, {
                    settlementNo: (0, id_1.bizNo)('ST'),
                    orderId,
                    workerId: order.workerId,
                    amount: (total - commission).toFixed(2),
                    commissionRate: commissionRate.toFixed(2),
                    commissionAmount: commission.toFixed(2),
                    status: constants_1.SettlementStatus.CALCULATED,
                }));
            }
            else {
                const team = await manager.findOne(team_entity_1.Team, { where: { id: order.teamId } });
                if (!team)
                    throw new biz_exception_1.BizException('商单团队不存在', biz_exception_1.BizCode.SETTLE_FAILED);
                const leaderRate = Number((await this.users.getConfig('leader_commission_rate', '8')) ?? 8);
                const retentionDays = Number((await this.users.getConfig('retention_days', '30')) ?? 30);
                const net = total - commission;
                const leaderBonus = Math.round(net * leaderRate) / 100;
                const pool = net - leaderBonus;
                rows.push(manager.create(settlement_entity_1.Settlement, {
                    settlementNo: (0, id_1.bizNo)('ST'),
                    orderId,
                    workerId: team.leaderWorkerId,
                    amount: leaderBonus.toFixed(2),
                    commissionRate: leaderRate.toFixed(2),
                    commissionAmount: commission.toFixed(2),
                    status: constants_1.SettlementStatus.CALCULATED,
                }));
                const members = team.memberWorkerIds ?? [];
                if (members.length > 0) {
                    const share = Math.floor((pool / members.length) * 100) / 100;
                    for (const workerId of members) {
                        rows.push(manager.create(settlement_entity_1.Settlement, {
                            settlementNo: (0, id_1.bizNo)('ST'),
                            orderId,
                            workerId,
                            amount: share.toFixed(2),
                            commissionRate: commissionRate.toFixed(2),
                            commissionAmount: '0',
                            workMinutes: 480,
                            status: constants_1.SettlementStatus.CALCULATED,
                            retentionBatch: `RET-${retentionDays}D-${order.orderNo}`,
                        }));
                    }
                }
            }
            await manager.save(rows);
            return { reused: false, settlements: rows.map((r) => ({ workerId: r.workerId, amount: Number(r.amount) })) };
        });
    }
    async byOrder(orderId) {
        return this.settlements.find({ where: { orderId } });
    }
    async byWorker(workerId) {
        return this.settlements.find({ where: { workerId }, order: { createdAt: 'DESC' } });
    }
    async releaseRetention(batch) {
        const rows = await this.settlements.find({ where: { retentionBatch: batch } });
        for (const row of rows) {
            row.retentionBatch = null;
            row.status = constants_1.SettlementStatus.CALCULATED;
        }
        await this.settlements.save(rows);
        return { released: rows.length };
    }
};
exports.SettlementService = SettlementService;
exports.SettlementService = SettlementService = SettlementService_1 = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, typeorm_1.InjectRepository)(settlement_entity_1.Settlement)),
    __param(1, (0, typeorm_1.InjectRepository)(order_entity_1.Order)),
    __param(2, (0, typeorm_1.InjectRepository)(team_entity_1.Team)),
    __metadata("design:paramtypes", [typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.DataSource,
        users_service_1.UsersService,
        config_1.ConfigService])
], SettlementService);
//# sourceMappingURL=settlement.service.js.map