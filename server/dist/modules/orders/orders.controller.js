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
exports.OrdersController = void 0;
const common_1 = require("@nestjs/common");
const swagger_1 = require("@nestjs/swagger");
const settlement_service_1 = require("../settlement/settlement.service");
const workers_service_1 = require("../workers/workers.service");
const order_dto_1 = require("./dto/order.dto");
const orders_service_1 = require("./orders.service");
let OrdersController = class OrdersController {
    orders;
    workers;
    settlements;
    constructor(orders, workers, settlements) {
        this.orders = orders;
        this.workers = workers;
        this.settlements = settlements;
    }
    createRetail(req, dto) {
        return this.orders.createRetail(req.user.id, { ...dto, serviceAt: dto.serviceAt ? new Date(dto.serviceAt) : undefined });
    }
    publishLead(req, dto) {
        return this.orders.publishLead(req.user.id, { ...dto, serviceAt: dto.serviceAt ? new Date(dto.serviceAt) : undefined });
    }
    async hall(req, q) {
        const worker = await this.workers.me(req.user.id);
        return this.orders.hall(worker.id, q.lat, q.lng, q.radius, q.skill);
    }
    mine(req) {
        return this.orders.listCustomer(req.user.id);
    }
    workerMine(req) {
        return this.workers.me(req.user.id).then((w) => this.orders.listWorker(w.id));
    }
    async directInbox(req) {
        const worker = await this.workers.me(req.user.id);
        return this.orders.directInbox(worker.id);
    }
    async directDecision(req, id, dto) {
        const worker = await this.workers.me(req.user.id);
        return this.orders.directDecision(Number(id), worker.id, dto.action);
    }
    decide(req, id, dto) {
        return this.orders.decide(req.user.id, Number(id), dto.action);
    }
    recommend(id) {
        return this.orders.recommend(Number(id));
    }
    detail(id) {
        return this.orders.detail(Number(id));
    }
    async accept(req, id) {
        const worker = await this.workers.me(req.user.id);
        return this.orders.accept(Number(id), worker.id);
    }
    async checkIn(req, id, dto) {
        const worker = await this.workers.me(req.user.id);
        return this.orders.checkIn(Number(id), worker.id, dto.lat, dto.lng);
    }
    async start(req, id) {
        const worker = await this.workers.me(req.user.id);
        return this.orders.startService(Number(id), worker.id);
    }
    async complete(req, id) {
        const order = await this.orders.complete(Number(id), req.user.id);
        await this.settlements.settleOrder(Number(id));
        return order;
    }
};
exports.OrdersController = OrdersController;
__decorate([
    (0, common_1.Post)('retail'),
    (0, swagger_1.ApiOperation)({ summary: '路径A：标准商城下单' }),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, order_dto_1.CreateOrderDto]),
    __metadata("design:returntype", void 0)
], OrdersController.prototype, "createRetail", null);
__decorate([
    (0, common_1.Post)('lead'),
    (0, swagger_1.ApiOperation)({ summary: '路径B：发布个性化用工需求（线索撮合）' }),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, order_dto_1.CreateOrderDto]),
    __metadata("design:returntype", void 0)
], OrdersController.prototype, "publishLead", null);
__decorate([
    (0, common_1.Get)('hall'),
    (0, swagger_1.ApiOperation)({ summary: '师傅抢单大厅（按距离筛选，地址脱敏）' }),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Query)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, order_dto_1.HallQuery]),
    __metadata("design:returntype", Promise)
], OrdersController.prototype, "hall", null);
__decorate([
    (0, common_1.Get)('mine'),
    (0, swagger_1.ApiOperation)({ summary: '我下的单' }),
    __param(0, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", void 0)
], OrdersController.prototype, "mine", null);
__decorate([
    (0, common_1.Get)('worker/mine'),
    (0, swagger_1.ApiOperation)({ summary: '我接的单' }),
    __param(0, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", void 0)
], OrdersController.prototype, "workerMine", null);
__decorate([
    (0, common_1.Get)('direct/inbox'),
    (0, swagger_1.ApiOperation)({ summary: '师傅端：指定给我的待确认订单' }),
    __param(0, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], OrdersController.prototype, "directInbox", null);
__decorate([
    (0, common_1.Post)('direct/:id/decision'),
    (0, swagger_1.ApiOperation)({ summary: '师傅确认/拒绝指定单' }),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Param)('id')),
    __param(2, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Number, order_dto_1.DirectDecisionDto]),
    __metadata("design:returntype", Promise)
], OrdersController.prototype, "directDecision", null);
__decorate([
    (0, common_1.Post)(':id/decide'),
    (0, swagger_1.ApiOperation)({ summary: '用户决策：继续撮合 / 重新发布（不重新填）' }),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Param)('id')),
    __param(2, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Number, order_dto_1.DecideDto]),
    __metadata("design:returntype", void 0)
], OrdersController.prototype, "decide", null);
__decorate([
    (0, common_1.Get)(':id/recommend'),
    (0, swagger_1.ApiOperation)({ summary: '智能匹配推荐（带推荐理由）' }),
    __param(0, (0, common_1.Param)('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Number]),
    __metadata("design:returntype", void 0)
], OrdersController.prototype, "recommend", null);
__decorate([
    (0, common_1.Get)(':id'),
    (0, swagger_1.ApiOperation)({ summary: '订单详情' }),
    __param(0, (0, common_1.Param)('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Number]),
    __metadata("design:returntype", void 0)
], OrdersController.prototype, "detail", null);
__decorate([
    (0, common_1.Post)(':id/accept'),
    (0, swagger_1.ApiOperation)({ summary: '抢单（档期校验 + 防囤单）' }),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Param)('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Number]),
    __metadata("design:returntype", Promise)
], OrdersController.prototype, "accept", null);
__decorate([
    (0, common_1.Post)(':id/check-in'),
    (0, swagger_1.ApiOperation)({ summary: '上门签到（LBS 围栏强校验）' }),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Param)('id')),
    __param(2, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Number, order_dto_1.CheckInDto]),
    __metadata("design:returntype", Promise)
], OrdersController.prototype, "checkIn", null);
__decorate([
    (0, common_1.Post)(':id/start'),
    (0, swagger_1.ApiOperation)({ summary: '开始服务' }),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Param)('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Number]),
    __metadata("design:returntype", Promise)
], OrdersController.prototype, "start", null);
__decorate([
    (0, common_1.Post)(':id/complete'),
    (0, swagger_1.ApiOperation)({ summary: '用户验收完成' }),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Param)('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Number]),
    __metadata("design:returntype", Promise)
], OrdersController.prototype, "complete", null);
exports.OrdersController = OrdersController = __decorate([
    (0, swagger_1.ApiTags)('订单'),
    (0, common_1.Controller)('orders'),
    __metadata("design:paramtypes", [orders_service_1.OrdersService,
        workers_service_1.WorkersService,
        settlement_service_1.SettlementService])
], OrdersController);
//# sourceMappingURL=orders.controller.js.map