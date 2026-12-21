"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.LbsModule = void 0;
const common_1 = require("@nestjs/common");
const users_module_1 = require("../users/users.module");
const lbs_controller_1 = require("./lbs.controller");
const lbs_service_1 = require("./lbs.service");
let LbsModule = class LbsModule {
};
exports.LbsModule = LbsModule;
exports.LbsModule = LbsModule = __decorate([
    (0, common_1.Module)({
        imports: [users_module_1.UsersModule],
        controllers: [lbs_controller_1.LbsController],
        providers: [lbs_service_1.LbsService],
        exports: [lbs_service_1.LbsService],
    })
], LbsModule);
//# sourceMappingURL=lbs.module.js.map