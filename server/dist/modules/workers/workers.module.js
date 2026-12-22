"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.WorkersModule = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const training_module_1 = require("../training/training.module");
const user_entity_1 = require("../users/entities/user.entity");
const worker_entity_1 = require("./entities/worker.entity");
const worker_favorite_entity_1 = require("./entities/worker-favorite.entity");
const identity_assist_service_1 = require("./identity-assist.service");
const workers_controller_1 = require("./workers.controller");
const workers_service_1 = require("./workers.service");
let WorkersModule = class WorkersModule {
};
exports.WorkersModule = WorkersModule;
exports.WorkersModule = WorkersModule = __decorate([
    (0, common_1.Module)({
        imports: [typeorm_1.TypeOrmModule.forFeature([worker_entity_1.Worker, user_entity_1.User, worker_favorite_entity_1.WorkerFavorite]), training_module_1.TrainingModule],
        controllers: [workers_controller_1.WorkersController],
        providers: [workers_service_1.WorkersService, identity_assist_service_1.IdentityAssistService],
        exports: [workers_service_1.WorkersService],
    })
], WorkersModule);
//# sourceMappingURL=workers.module.js.map