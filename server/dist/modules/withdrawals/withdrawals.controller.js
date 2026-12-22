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
exports.AdminWithdrawalsController = exports.WithdrawalsController = void 0;
const common_1 = require("@nestjs/common");
const swagger_1 = require("@nestjs/swagger");
const constants_1 = require("../../common/constants");
const roles_decorator_1 = require("../../common/decorators/roles.decorator");
const roles_guard_1 = require("../../common/guards/roles.guard");
const withdrawal_dto_1 = require("./dto/withdrawal.dto");
const withdrawals_service_1 = require("./withdrawals.service");
let WithdrawalsController = class WithdrawalsController {
    withdrawals;
    constructor(withdrawals) {
        this.withdrawals = withdrawals;
    }
    wallet(req) {
        return this.withdrawals.wallet(req.user.id);
    }
    account(req) {
        return this.withdrawals.account(req.user.id);
    }
    bind(req, dto) {
        return this.withdrawals.bindAccount(req.user.id, dto);
    }
    apply(req, dto) {
        return this.withdrawals.apply(req.user.id, dto);
    }
    mine(req) {
        return this.withdrawals.mine(req.user.id);
    }
    cancel(req, id) {
        return this.withdrawals.cancel(req.user.id, Number(id));
    }
};
exports.WithdrawalsController = WithdrawalsController;
__decorate([
    (0, common_1.Get)('wallet'),
    (0, swagger_1.ApiOperation)({ summary: '我的钱包概览' }),
    __param(0, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", void 0)
], WithdrawalsController.prototype, "wallet", null);
__decorate([
    (0, common_1.Get)('account'),
    (0, swagger_1.ApiOperation)({ summary: '我的收款账户（脱敏）' }),
    __param(0, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", void 0)
], WithdrawalsController.prototype, "account", null);
__decorate([
    (0, common_1.Put)('account'),
    (0, swagger_1.ApiOperation)({ summary: '绑定/更新收款账户' }),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, withdrawal_dto_1.BindWithdrawalAccountDto]),
    __metadata("design:returntype", void 0)
], WithdrawalsController.prototype, "bind", null);
__decorate([
    (0, common_1.Post)('apply'),
    (0, swagger_1.ApiOperation)({ summary: '申请提现（待审核，非真实打款）' }),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, withdrawal_dto_1.ApplyWithdrawalDto]),
    __metadata("design:returntype", void 0)
], WithdrawalsController.prototype, "apply", null);
__decorate([
    (0, common_1.Get)('mine'),
    (0, swagger_1.ApiOperation)({ summary: '我的提现记录' }),
    __param(0, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", void 0)
], WithdrawalsController.prototype, "mine", null);
__decorate([
    (0, common_1.Post)(':id/cancel'),
    (0, swagger_1.ApiOperation)({ summary: '取消待审核提现' }),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Param)('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Number]),
    __metadata("design:returntype", void 0)
], WithdrawalsController.prototype, "cancel", null);
exports.WithdrawalsController = WithdrawalsController = __decorate([
    (0, swagger_1.ApiTags)('师傅提现'),
    (0, common_1.Controller)('withdrawals'),
    (0, common_1.UseGuards)(roles_guard_1.RolesGuard),
    (0, roles_decorator_1.Roles)(constants_1.UserRole.WORKER),
    __metadata("design:paramtypes", [withdrawals_service_1.WithdrawalsService])
], WithdrawalsController);
let AdminWithdrawalsController = class AdminWithdrawalsController {
    withdrawals;
    constructor(withdrawals) {
        this.withdrawals = withdrawals;
    }
    list(status) {
        return this.withdrawals.adminList(status === undefined || status === '' ? undefined : Number(status));
    }
    detail(id) {
        return this.withdrawals.adminDetail(Number(id));
    }
    approve(id, dto) {
        return this.withdrawals.decide(Number(id), constants_1.WithdrawalStatus.PAID, dto.remark);
    }
    reject(id, dto) {
        return this.withdrawals.decide(Number(id), constants_1.WithdrawalStatus.REJECTED, dto.remark);
    }
};
exports.AdminWithdrawalsController = AdminWithdrawalsController;
__decorate([
    (0, common_1.Get)(),
    (0, swagger_1.ApiOperation)({ summary: '提现申请列表' }),
    __param(0, (0, common_1.Query)('status')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", void 0)
], AdminWithdrawalsController.prototype, "list", null);
__decorate([
    (0, common_1.Get)(':id'),
    (0, swagger_1.ApiOperation)({ summary: '提现详情（管理员可见完整账户）' }),
    __param(0, (0, common_1.Param)('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Number]),
    __metadata("design:returntype", void 0)
], AdminWithdrawalsController.prototype, "detail", null);
__decorate([
    (0, common_1.Post)(':id/approve'),
    (0, swagger_1.ApiOperation)({ summary: '审核通过' }),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Number, withdrawal_dto_1.WithdrawalDecisionDto]),
    __metadata("design:returntype", void 0)
], AdminWithdrawalsController.prototype, "approve", null);
__decorate([
    (0, common_1.Post)(':id/reject'),
    (0, swagger_1.ApiOperation)({ summary: '驳回并释放额度' }),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Number, withdrawal_dto_1.WithdrawalDecisionDto]),
    __metadata("design:returntype", void 0)
], AdminWithdrawalsController.prototype, "reject", null);
exports.AdminWithdrawalsController = AdminWithdrawalsController = __decorate([
    (0, swagger_1.ApiTags)('后台提现审核'),
    (0, common_1.Controller)('admin/withdrawals'),
    (0, common_1.UseGuards)(roles_guard_1.RolesGuard),
    (0, roles_decorator_1.Roles)(constants_1.UserRole.ADMIN),
    __metadata("design:paramtypes", [withdrawals_service_1.WithdrawalsService])
], AdminWithdrawalsController);
//# sourceMappingURL=withdrawals.controller.js.map