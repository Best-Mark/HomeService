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
Object.defineProperty(exports, "__esModule", { value: true });
exports.WithdrawalsService = void 0;
const common_1 = require("@nestjs/common");
const config_1 = require("@nestjs/config");
const typeorm_1 = require("@nestjs/typeorm");
const typeorm_2 = require("typeorm");
const constants_1 = require("../../common/constants");
const biz_exception_1 = require("../../common/responses/biz.exception");
const id_1 = require("../../common/utils/id");
const secret_1 = require("../../common/utils/secret");
const order_entity_1 = require("../orders/entities/order.entity");
const settlement_entity_1 = require("../settlement/entities/settlement.entity");
const users_service_1 = require("../users/users.service");
const workers_service_1 = require("../workers/workers.service");
const withdrawal_account_entity_1 = require("./entities/withdrawal-account.entity");
const withdrawal_entity_1 = require("./entities/withdrawal.entity");
let WithdrawalsService = class WithdrawalsService {
    withdrawals;
    accounts;
    settlements;
    orders;
    workers;
    users;
    config;
    constructor(withdrawals, accounts, settlements, orders, workers, users, config) {
        this.withdrawals = withdrawals;
        this.accounts = accounts;
        this.settlements = settlements;
        this.orders = orders;
        this.workers = workers;
        this.users = users;
        this.config = config;
    }
    async wallet(userId) {
        const worker = await this.workers.me(userId);
        const rows = await this.settlements.find({ where: { workerId: worker.id } });
        const earned = rows
            .filter((row) => [constants_1.SettlementStatus.CALCULATED, constants_1.SettlementStatus.PAID].includes(row.status) && !row.retentionBatch)
            .reduce((sum, row) => sum + Number(row.amount), 0);
        const unsettledSettlements = rows
            .filter((row) => ![constants_1.SettlementStatus.CALCULATED, constants_1.SettlementStatus.PAID].includes(row.status) || Boolean(row.retentionBatch))
            .reduce((sum, row) => sum + Number(row.amount), 0);
        const settledOrderIds = new Set(rows.map((row) => row.orderId));
        const pendingOrders = await this.orders.find({
            where: { workerId: worker.id, status: constants_1.OrderStatus.PENDING_ACCEPTANCE },
        });
        const pendingAcceptance = pendingOrders
            .filter((order) => !settledOrderIds.has(order.id))
            .reduce((sum, order) => sum + Number(order.amount), 0);
        const unsettled = unsettledSettlements + pendingAcceptance;
        const history = await this.withdrawals.find({ where: { workerId: worker.id } });
        const paid = history
            .filter((row) => [constants_1.WithdrawalStatus.PENDING, constants_1.WithdrawalStatus.PAID].includes(row.status))
            .reduce((sum, row) => sum + Number(row.amount), 0);
        const pending = history
            .filter((row) => row.status === constants_1.WithdrawalStatus.PENDING)
            .reduce((sum, row) => sum + Number(row.amount), 0);
        const minAmount = Number((await this.users.getConfig('withdraw_min_amount', '10')) ?? 10);
        const dailyLimit = Number((await this.users.getConfig('withdraw_daily_limit', '3')) ?? 3);
        const todayStart = new Date();
        todayStart.setHours(0, 0, 0, 0);
        const todayUsed = history.filter((row) => row.requestedAt >= todayStart).length;
        return {
            earned: earned.toFixed(2),
            unsettled: unsettled.toFixed(2),
            pendingAcceptance: pendingAcceptance.toFixed(2),
            withdrawn: paid.toFixed(2),
            available: Math.max(0, earned - paid).toFixed(2),
            pending: pending.toFixed(2),
            settlementCount: rows.length,
            minAmount,
            dailyLimit,
            todayUsed,
        };
    }
    async account(userId) {
        const worker = await this.workers.me(userId);
        const rows = await this.accounts.find({ where: { workerId: worker.id } });
        return rows.map((row) => ({
            target: row.type,
            accountName: row.accountName,
            bankName: row.bankName,
            account: this.detailOf(row),
        }));
    }
    async bindAccount(userId, dto) {
        const worker = await this.workers.me(userId);
        if (dto.target === constants_1.WithdrawalTarget.BANK && !dto.bankName) {
            throw new biz_exception_1.BizException('银行卡需填写开户行', biz_exception_1.BizCode.FORBIDDEN);
        }
        const secret = this.config.get('auth.jwtSecret') || '';
        const encrypted = (0, secret_1.encryptSecret)(dto.account.trim(), secret);
        let row = await this.accounts.findOne({ where: { workerId: worker.id, type: dto.target } });
        if (row) {
            row.accountEncrypted = encrypted;
            row.accountName = dto.accountName.trim();
            row.bankName = dto.bankName?.trim() || null;
        }
        else {
            row = this.accounts.create({
                workerId: worker.id,
                type: dto.target,
                accountEncrypted: encrypted,
                accountName: dto.accountName.trim(),
                bankName: dto.bankName?.trim() || null,
            });
        }
        await this.accounts.save(row);
        return {
            target: row.type,
            account: this.detailOf(row),
            accountName: row.accountName,
            bankName: row.bankName,
        };
    }
    async apply(userId, dto) {
        const worker = await this.workers.me(userId);
        const wallet = await this.wallet(userId);
        const amount = Number(dto.amount);
        if (amount < wallet.minAmount) {
            throw new biz_exception_1.BizException(`单笔最低提现 ${wallet.minAmount} 元`, biz_exception_1.BizCode.FORBIDDEN);
        }
        if (amount > Number(wallet.available)) {
            const hint = Number(wallet.unsettled) > 0 ? `，未结算 ¥${wallet.unsettled} 暂不可提现` : '';
            throw new biz_exception_1.BizException(`可提现余额不足${hint}`, biz_exception_1.BizCode.INSUFFICIENT_BALANCE);
        }
        if (wallet.todayUsed >= wallet.dailyLimit) {
            throw new biz_exception_1.BizException(`今日提现次数已达上限 ${wallet.dailyLimit} 次`, biz_exception_1.BizCode.FORBIDDEN);
        }
        const account = await this.accounts.findOne({
            where: { workerId: worker.id, type: dto.target },
        });
        if (!account)
            throw new biz_exception_1.BizException('请先绑定该收款账户', biz_exception_1.BizCode.NOT_FOUND);
        const row = this.withdrawals.create({
            withdrawalNo: (0, id_1.bizNo)('WD'),
            workerId: worker.id,
            amount: amount.toFixed(2),
            fee: '0.00',
            status: constants_1.WithdrawalStatus.PENDING,
            target: dto.target,
            accountSnapshot: this.detailOf(account),
            accountName: account.accountName,
            remark: dto.remark?.trim() || null,
            paidAt: null,
        });
        await this.withdrawals.save(row);
        return this.serialize(row);
    }
    async mine(userId) {
        const worker = await this.workers.me(userId);
        const rows = await this.withdrawals.find({
            where: { workerId: worker.id },
            order: { requestedAt: 'DESC' },
        });
        return rows.map((row) => this.serialize(row));
    }
    async cancel(userId, id) {
        const worker = await this.workers.me(userId);
        const row = await this.withdrawals.findOne({ where: { id } });
        if (!row || row.workerId !== worker.id)
            throw new biz_exception_1.BizException('提现记录不存在', biz_exception_1.BizCode.NOT_FOUND);
        if (row.status !== constants_1.WithdrawalStatus.PENDING)
            throw new biz_exception_1.BizException('该申请已进入处理流程', biz_exception_1.BizCode.ORDER_STATE);
        row.status = constants_1.WithdrawalStatus.REJECTED;
        row.remark = '师傅主动取消';
        await this.withdrawals.save(row);
        return this.serialize(row);
    }
    async adminList(status) {
        const rows = await this.withdrawals.find({
            where: status === undefined ? {} : { status },
            order: { requestedAt: 'DESC' },
            take: 200,
        });
        return rows.map((row) => this.serialize(row));
    }
    async adminDetail(id) {
        const row = await this.withdrawals.findOne({ where: { id } });
        if (!row)
            throw new biz_exception_1.BizException('提现记录不存在', biz_exception_1.BizCode.NOT_FOUND);
        const account = await this.accounts.findOne({
            where: { workerId: row.workerId, type: row.target },
        });
        const secret = this.config.get('auth.jwtSecret') || '';
        return {
            ...this.serialize(row),
            fullAccount: account ? (0, secret_1.decryptSecret)(account.accountEncrypted, secret) : '',
            bankName: account?.bankName ?? null,
        };
    }
    async decide(id, status, remark) {
        const row = await this.withdrawals.findOne({ where: { id } });
        if (!row)
            throw new biz_exception_1.BizException('提现记录不存在', biz_exception_1.BizCode.NOT_FOUND);
        if (row.status !== constants_1.WithdrawalStatus.PENDING)
            throw new biz_exception_1.BizException('该申请已处理', biz_exception_1.BizCode.ORDER_STATE);
        row.status = status;
        row.remark = remark?.trim() || null;
        if (status === constants_1.WithdrawalStatus.PAID)
            row.paidAt = new Date();
        await this.withdrawals.save(row);
        return this.serialize(row);
    }
    detailOf(account) {
        const secret = this.config.get('auth.jwtSecret') || '';
        return (0, secret_1.maskAccount)((0, secret_1.decryptSecret)(account.accountEncrypted, secret));
    }
    serialize(row) {
        return {
            id: row.id,
            withdrawalNo: row.withdrawalNo,
            amount: Number(row.amount),
            fee: Number(row.fee),
            status: row.status,
            target: row.target,
            account: row.accountSnapshot,
            accountName: row.accountName,
            remark: row.remark,
            requestedAt: row.requestedAt,
            paidAt: row.paidAt,
            updatedAt: row.updatedAt,
        };
    }
};
exports.WithdrawalsService = WithdrawalsService;
exports.WithdrawalsService = WithdrawalsService = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, typeorm_1.InjectRepository)(withdrawal_entity_1.Withdrawal)),
    __param(1, (0, typeorm_1.InjectRepository)(withdrawal_account_entity_1.WithdrawalAccount)),
    __param(2, (0, typeorm_1.InjectRepository)(settlement_entity_1.Settlement)),
    __param(3, (0, typeorm_1.InjectRepository)(order_entity_1.Order)),
    __metadata("design:paramtypes", [typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository,
        workers_service_1.WorkersService,
        users_service_1.UsersService,
        config_1.ConfigService])
], WithdrawalsService);
//# sourceMappingURL=withdrawals.service.js.map