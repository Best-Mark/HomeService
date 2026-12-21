"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.SystemModule = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const users_module_1 = require("../users/users.module");
const system_log_entity_1 = require("./entities/system-log.entity");
const self_heal_service_1 = require("./self-heal.service");
const system_controller_1 = require("./system.controller");
const update_service_1 = require("./update.service");
let SystemModule = class SystemModule {
};
exports.SystemModule = SystemModule;
exports.SystemModule = SystemModule = __decorate([
    (0, common_1.Module)({
        imports: [typeorm_1.TypeOrmModule.forFeature([system_log_entity_1.SystemLog]), users_module_1.UsersModule],
        controllers: [system_controller_1.SystemController],
        providers: [self_heal_service_1.SelfHealService, update_service_1.UpdateService],
        exports: [self_heal_service_1.SelfHealService, update_service_1.UpdateService],
    })
], SystemModule);
//# sourceMappingURL=system.module.js.map