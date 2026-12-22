"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.WorkerServicesModule = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const users_module_1 = require("../users/users.module");
const workers_module_1 = require("../workers/workers.module");
const worker_service_entity_1 = require("./entities/worker-service.entity");
const worker_services_controller_1 = require("./worker-services.controller");
const worker_services_service_1 = require("./worker-services.service");
let WorkerServicesModule = class WorkerServicesModule {
};
exports.WorkerServicesModule = WorkerServicesModule;
exports.WorkerServicesModule = WorkerServicesModule = __decorate([
    (0, common_1.Module)({
        imports: [typeorm_1.TypeOrmModule.forFeature([worker_service_entity_1.WorkerService]), workers_module_1.WorkersModule, users_module_1.UsersModule],
        controllers: [worker_services_controller_1.WorkerServicesController],
        providers: [worker_services_service_1.WorkerServicesService],
        exports: [worker_services_service_1.WorkerServicesService],
    })
], WorkerServicesModule);
//# sourceMappingURL=worker-services.module.js.map