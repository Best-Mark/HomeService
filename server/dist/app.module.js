"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.AppModule = void 0;
const common_1 = require("@nestjs/common");
const config_1 = require("@nestjs/config");
const schedule_1 = require("@nestjs/schedule");
const configuration_1 = __importDefault(require("./config/configuration"));
const env_validation_1 = require("./config/env.validation");
const database_module_1 = require("./database/database.module");
const bootstrap_service_1 = require("./database/bootstrap.service");
const health_module_1 = require("./modules/health/health.module");
const auth_module_1 = require("./modules/auth/auth.module");
const users_module_1 = require("./modules/users/users.module");
const training_module_1 = require("./modules/training/training.module");
const workers_module_1 = require("./modules/workers/workers.module");
const orders_module_1 = require("./modules/orders/orders.module");
const companies_module_1 = require("./modules/companies/companies.module");
const teams_module_1 = require("./modules/teams/teams.module");
const settlement_module_1 = require("./modules/settlement/settlement.module");
const payment_module_1 = require("./modules/payment/payment.module");
const lbs_module_1 = require("./modules/lbs/lbs.module");
const upload_module_1 = require("./modules/upload/upload.module");
const system_module_1 = require("./modules/system/system.module");
const worker_services_module_1 = require("./modules/worker-services/worker-services.module");
const withdrawals_module_1 = require("./modules/withdrawals/withdrawals.module");
const worker_console_module_1 = require("./modules/worker-console/worker-console.module");
const reviews_module_1 = require("./modules/reviews/reviews.module");
let AppModule = class AppModule {
};
exports.AppModule = AppModule;
exports.AppModule = AppModule = __decorate([
    (0, common_1.Module)({
        imports: [
            config_1.ConfigModule.forRoot({
                isGlobal: true,
                cache: true,
                envFilePath: ['.env.local', '.env', '../.env'],
                load: [configuration_1.default],
                validate: env_validation_1.validateEnv,
            }),
            schedule_1.ScheduleModule.forRoot(),
            database_module_1.DatabaseModule,
            health_module_1.HealthModule,
            auth_module_1.AuthModule,
            users_module_1.UsersModule,
            training_module_1.TrainingModule,
            workers_module_1.WorkersModule,
            orders_module_1.OrdersModule,
            companies_module_1.CompaniesModule,
            teams_module_1.TeamsModule,
            settlement_module_1.SettlementModule,
            payment_module_1.PaymentModule,
            lbs_module_1.LbsModule,
            upload_module_1.UploadModule,
            system_module_1.SystemModule,
            worker_services_module_1.WorkerServicesModule,
            withdrawals_module_1.WithdrawalsModule,
            worker_console_module_1.WorkerConsoleModule,
            reviews_module_1.ReviewsModule,
        ],
        providers: [bootstrap_service_1.BootstrapService],
    })
], AppModule);
//# sourceMappingURL=app.module.js.map