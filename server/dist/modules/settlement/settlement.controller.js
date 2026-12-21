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
exports.SettlementController = void 0;
const common_1 = require("@nestjs/common");
const swagger_1 = require("@nestjs/swagger");
const workers_service_1 = require("../workers/workers.service");
const settlement_service_1 = require("./settlement.service");
let SettlementController = class SettlementController {
    settlements;
    workers;
    constructor(settlements, workers) {
        this.settlements = settlements;
        this.workers = workers;
    }
    settle(id) {
        return this.settlements.settleOrder(Number(id));
    }
    byOrder(id) {
        return this.settlements.byOrder(Number(id));
    }
    async mine(req) {
        const worker = await this.workers.me(req.user.id);
        return this.settlements.byWorker(worker.id);
    }
    release(dto) {
        return this.settlements.releaseRetention(dto.batch);
    }
};
exports.SettlementController = SettlementController;
__decorate([
    (0, common_1.Post)('order/:id'),
    (0, swagger_1.ApiOperation)({ summary: '订单验收后触发分账（幂等）' }),
    __param(0, (0, common_1.Param)('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Number]),
    __metadata("design:returntype", void 0)
], SettlementController.prototype, "settle", null);
__decorate([
    (0, common_1.Get)('order/:id'),
    (0, swagger_1.ApiOperation)({ summary: '订单分账明细' }),
    __param(0, (0, common_1.Param)('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Number]),
    __metadata("design:returntype", void 0)
], SettlementController.prototype, "byOrder", null);
__decorate([
    (0, common_1.Get)('mine'),
    (0, swagger_1.ApiOperation)({ summary: '我的收入明细' }),
    __param(0, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], SettlementController.prototype, "mine", null);
__decorate([
    (0, common_1.Post)('release-retention'),
    (0, swagger_1.ApiOperation)({ summary: '释放冻结质保金（运营/定时任务）' }),
    __param(0, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", void 0)
], SettlementController.prototype, "release", null);
exports.SettlementController = SettlementController = __decorate([
    (0, swagger_1.ApiTags)('资金结算'),
    (0, common_1.Controller)('settlements'),
    __metadata("design:paramtypes", [settlement_service_1.SettlementService,
        workers_service_1.WorkersService])
], SettlementController);
//# sourceMappingURL=settlement.controller.js.map