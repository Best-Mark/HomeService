"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.WithdrawalsModule = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const order_entity_1 = require("../orders/entities/order.entity");
const settlement_entity_1 = require("../settlement/entities/settlement.entity");
const users_module_1 = require("../users/users.module");
const workers_module_1 = require("../workers/workers.module");
const withdrawal_account_entity_1 = require("./entities/withdrawal-account.entity");
const withdrawal_entity_1 = require("./entities/withdrawal.entity");
const withdrawals_controller_1 = require("./withdrawals.controller");
const withdrawals_service_1 = require("./withdrawals.service");
let WithdrawalsModule = class WithdrawalsModule {
};
exports.WithdrawalsModule = WithdrawalsModule;
exports.WithdrawalsModule = WithdrawalsModule = __decorate([
    (0, common_1.Module)({
        imports: [
            typeorm_1.TypeOrmModule.forFeature([withdrawal_entity_1.Withdrawal, withdrawal_account_entity_1.WithdrawalAccount, settlement_entity_1.Settlement, order_entity_1.Order]),
            users_module_1.UsersModule,
            workers_module_1.WorkersModule,
        ],
        controllers: [withdrawals_controller_1.WithdrawalsController, withdrawals_controller_1.AdminWithdrawalsController],
        providers: [withdrawals_service_1.WithdrawalsService],
        exports: [withdrawals_service_1.WithdrawalsService],
    })
], WithdrawalsModule);
//# sourceMappingURL=withdrawals.module.js.map