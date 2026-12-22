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
exports.WorkerConsoleController = void 0;
const common_1 = require("@nestjs/common");
const swagger_1 = require("@nestjs/swagger");
const constants_1 = require("../../common/constants");
const roles_decorator_1 = require("../../common/decorators/roles.decorator");
const roles_guard_1 = require("../../common/guards/roles.guard");
const biz_exception_1 = require("../../common/responses/biz.exception");
const orders_service_1 = require("../orders/orders.service");
const settlement_service_1 = require("../settlement/settlement.service");
const withdrawals_service_1 = require("../withdrawals/withdrawals.service");
const worker_services_service_1 = require("../worker-services/worker-services.service");
const workers_service_1 = require("../workers/workers.service");
let WorkerConsoleController = class WorkerConsoleController {
    workers;
    orders;
    settlements;
    withdrawals;
    services;
    constructor(workers, orders, settlements, withdrawals, services) {
        this.workers = workers;
        this.orders = orders;
        this.settlements = settlements;
        this.withdrawals = withdrawals;
        this.services = services;
    }
    async overview(req) {
        const worker = await this.workers.me(req.user.id);
        const [wallet, orders, services, settlements] = await Promise.all([
            this.withdrawals.wallet(req.user.id),
            this.orders.listWorker(worker.id),
            this.services.mine(req.user.id),
            this.settlements.byWorker(worker.id),
        ]);
        const counts = {
            ongoing: orders.filter((o) => [constants_1.OrderStatus.ACCEPTED, constants_1.OrderStatus.CHECKED_IN, constants_1.OrderStatus.IN_SERVICE].includes(o.status)).length,
            toCheckIn: orders.filter((o) => o.status === constants_1.OrderStatus.ACCEPTED).length,
            completed: orders.filter((o) => o.status === constants_1.OrderStatus.COMPLETED || o.status === constants_1.OrderStatus.RATED).length,
        };
        return {
            worker,
            wallet,
            counts,
            recentOrders: this.decorateOrders(orders.slice(0, 5), settlements),
            serviceCount: services.length,
            onlineServiceCount: services.filter((s) => s.status === 1).length,
        };
    }
    async listOrders(req) {
        const worker = await this.workers.me(req.user.id);
        const [orders, settlements] = await Promise.all([
            this.orders.listWorker(worker.id),
            this.settlements.byWorker(worker.id),
        ]);
        return this.decorateOrders(orders, settlements);
    }
    async orderDetail(req, id) {
        const worker = await this.workers.me(req.user.id);
        const detail = await this.orders.detail(Number(id));
        if (detail.workerId !== worker.id)
            throw new biz_exception_1.BizException('不是你的订单', biz_exception_1.BizCode.FORBIDDEN);
        const settlements = await this.settlements.byOrder(Number(id));
        const decorated = this.decorateOrders([detail], settlements)[0];
        return { ...decorated, address: maskAddress(detail.address) };
    }
    async accept(req, id) {
        const worker = await this.workers.me(req.user.id);
        return this.orders.accept(Number(id), worker.id);
    }
    async checkIn(req, id, dto) {
        const worker = await this.workers.me(req.user.id);
        return this.orders.checkIn(Number(id), worker.id, Number(dto.lat), Number(dto.lng));
    }
    async start(req, id) {
        const worker = await this.workers.me(req.user.id);
        return this.orders.startService(Number(id), worker.id);
    }
    async finish(req, id) {
        const worker = await this.workers.me(req.user.id);
        const order = await this.orders.finishByWorker(Number(id), worker.id);
        return { order, settlement: null };
    }
    decorateOrders(orders, settlements) {
        const byOrder = new Map();
        for (const row of settlements) {
            if (!byOrder.has(row.orderId))
                byOrder.set(row.orderId, row);
        }
        return orders.map((order) => {
            const row = byOrder.get(order.id);
            const status = row?.status ?? constants_1.SettlementStatus.PENDING;
            const withdrawalBlocked = Boolean(row?.retentionBatch);
            return {
                ...order,
                settlementStatus: status,
                settlementStatusLabel: withdrawalBlocked ? '质保金冻结中' : constants_1.SETTLEMENT_STATUS_LABEL[status] || '待结算',
                settlementAmount: row ? Number(row.amount) : null,
                settlementNo: row?.settlementNo ?? null,
                withdrawalBlocked,
            };
        });
    }
};
exports.WorkerConsoleController = WorkerConsoleController;
__decorate([
    (0, common_1.Get)('overview'),
    (0, swagger_1.ApiOperation)({ summary: '师傅端首页：档案 + 钱包 + 订单概览 + 常用操作' }),
    __param(0, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], WorkerConsoleController.prototype, "overview", null);
__decorate([
    (0, common_1.Get)('orders'),
    (0, swagger_1.ApiOperation)({ summary: '我的订单（支持状态筛选）' }),
    __param(0, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], WorkerConsoleController.prototype, "listOrders", null);
__decorate([
    (0, common_1.Get)('orders/:id'),
    (0, swagger_1.ApiOperation)({ summary: '订单详情（地址脱敏，不返回客户联系方式）' }),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Param)('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Number]),
    __metadata("design:returntype", Promise)
], WorkerConsoleController.prototype, "orderDetail", null);
__decorate([
    (0, common_1.Post)('orders/:id/accept'),
    (0, swagger_1.ApiOperation)({ summary: '抢单' }),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Param)('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Number]),
    __metadata("design:returntype", Promise)
], WorkerConsoleController.prototype, "accept", null);
__decorate([
    (0, common_1.Post)('orders/:id/check-in'),
    (0, swagger_1.ApiOperation)({ summary: '上门签到' }),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Param)('id')),
    __param(2, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Number, Object]),
    __metadata("design:returntype", Promise)
], WorkerConsoleController.prototype, "checkIn", null);
__decorate([
    (0, common_1.Post)('orders/:id/start'),
    (0, swagger_1.ApiOperation)({ summary: '开始服务' }),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Param)('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Number]),
    __metadata("design:returntype", Promise)
], WorkerConsoleController.prototype, "start", null);
__decorate([
    (0, common_1.Post)('orders/:id/finish'),
    (0, swagger_1.ApiOperation)({ summary: '完成服务并进入待验收，客户确认或超时后结算' }),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Param)('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Number]),
    __metadata("design:returntype", Promise)
], WorkerConsoleController.prototype, "finish", null);
exports.WorkerConsoleController = WorkerConsoleController = __decorate([
    (0, swagger_1.ApiTags)('师傅独立工作台'),
    (0, common_1.Controller)('worker-console'),
    (0, common_1.UseGuards)(roles_guard_1.RolesGuard),
    (0, roles_decorator_1.Roles)(constants_1.UserRole.WORKER),
    __metadata("design:paramtypes", [workers_service_1.WorkersService,
        orders_service_1.OrdersService,
        settlement_service_1.SettlementService,
        withdrawals_service_1.WithdrawalsService,
        worker_services_service_1.WorkerServicesService])
], WorkerConsoleController);
function maskAddress(address) {
    const text = String(address || '');
    if (!text)
        return '服务地点已隐藏';
    if (text.length <= 8)
        return '服务地点已隐藏';
    return `${text.slice(0, 6)}…${text.slice(-4)}`;
}
//# sourceMappingURL=worker-console.controller.js.map