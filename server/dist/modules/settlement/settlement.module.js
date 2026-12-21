"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.SettlementModule = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const order_entity_1 = require("../orders/entities/order.entity");
const team_entity_1 = require("../teams/entities/team.entity");
const users_module_1 = require("../users/users.module");
const workers_module_1 = require("../workers/workers.module");
const settlement_entity_1 = require("./entities/settlement.entity");
const settlement_controller_1 = require("./settlement.controller");
const settlement_service_1 = require("./settlement.service");
let SettlementModule = class SettlementModule {
};
exports.SettlementModule = SettlementModule;
exports.SettlementModule = SettlementModule = __decorate([
    (0, common_1.Module)({
        imports: [
            typeorm_1.TypeOrmModule.forFeature([settlement_entity_1.Settlement, order_entity_1.Order, team_entity_1.Team]),
            users_module_1.UsersModule,
            workers_module_1.WorkersModule,
        ],
        controllers: [settlement_controller_1.SettlementController],
        providers: [settlement_service_1.SettlementService],
        exports: [settlement_service_1.SettlementService],
    })
], SettlementModule);
//# sourceMappingURL=settlement.module.js.map