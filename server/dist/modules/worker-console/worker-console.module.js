"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.WorkerConsoleModule = void 0;
const common_1 = require("@nestjs/common");
const orders_module_1 = require("../orders/orders.module");
const settlement_module_1 = require("../settlement/settlement.module");
const withdrawals_module_1 = require("../withdrawals/withdrawals.module");
const worker_services_module_1 = require("../worker-services/worker-services.module");
const workers_module_1 = require("../workers/workers.module");
const worker_console_controller_1 = require("./worker-console.controller");
let WorkerConsoleModule = class WorkerConsoleModule {
};
exports.WorkerConsoleModule = WorkerConsoleModule;
exports.WorkerConsoleModule = WorkerConsoleModule = __decorate([
    (0, common_1.Module)({
        imports: [
            workers_module_1.WorkersModule,
            orders_module_1.OrdersModule,
            settlement_module_1.SettlementModule,
            withdrawals_module_1.WithdrawalsModule,
            worker_services_module_1.WorkerServicesModule,
        ],
        controllers: [worker_console_controller_1.WorkerConsoleController],
    })
], WorkerConsoleModule);
//# sourceMappingURL=worker-console.module.js.map