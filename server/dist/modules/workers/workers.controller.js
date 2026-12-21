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
exports.WorkersController = void 0;
const common_1 = require("@nestjs/common");
const swagger_1 = require("@nestjs/swagger");
const worker_dto_1 = require("./dto/worker.dto");
const workers_service_1 = require("./workers.service");
let WorkersController = class WorkersController {
    workers;
    constructor(workers) {
        this.workers = workers;
    }
    register(req, dto) {
        return this.workers.register(req.user.id, dto);
    }
    me(req) {
        return this.workers.me(req.user.id);
    }
    update(req, dto) {
        return this.workers.updateProfile(req.user.id, dto);
    }
    setStatus(req, dto) {
        return this.workers.setStatus(req.user.id, dto.status);
    }
    reportLocation(req, dto) {
        return this.workers.reportLocation(req.user.id, dto.lat, dto.lng);
    }
    nearby(q) {
        return this.workers.findNearby(q.lat, q.lng, q.radius, q.skill);
    }
};
exports.WorkersController = WorkersController;
__decorate([
    (0, common_1.Post)('register'),
    (0, swagger_1.ApiOperation)({ summary: '持证注册（校验证书码并核销）' }),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, worker_dto_1.RegisterWorkerDto]),
    __metadata("design:returntype", void 0)
], WorkersController.prototype, "register", null);
__decorate([
    (0, common_1.Get)('me'),
    (0, swagger_1.ApiOperation)({ summary: '我的师傅档案' }),
    __param(0, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", void 0)
], WorkersController.prototype, "me", null);
__decorate([
    (0, common_1.Put)('me'),
    (0, swagger_1.ApiOperation)({ summary: '更新擅长技能/服务区域' }),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, worker_dto_1.UpdateWorkerDto]),
    __metadata("design:returntype", void 0)
], WorkersController.prototype, "update", null);
__decorate([
    (0, common_1.Put)('status'),
    (0, swagger_1.ApiOperation)({ summary: '接单中 / 休息中 开关' }),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, worker_dto_1.WorkerStatusDto]),
    __metadata("design:returntype", void 0)
], WorkersController.prototype, "setStatus", null);
__decorate([
    (0, common_1.Post)('location'),
    (0, swagger_1.ApiOperation)({ summary: '上报实时位置（轨迹/网格调度）' }),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, worker_dto_1.LocationDto]),
    __metadata("design:returntype", void 0)
], WorkersController.prototype, "reportLocation", null);
__decorate([
    (0, common_1.Get)('nearby'),
    (0, swagger_1.ApiOperation)({ summary: '附近可接单师傅（地图找人/调度用）' }),
    __param(0, (0, common_1.Query)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [worker_dto_1.NearbyQuery]),
    __metadata("design:returntype", void 0)
], WorkersController.prototype, "nearby", null);
exports.WorkersController = WorkersController = __decorate([
    (0, swagger_1.ApiTags)('师傅工作台'),
    (0, common_1.Controller)('workers'),
    __metadata("design:paramtypes", [workers_service_1.WorkersService])
], WorkersController);
//# sourceMappingURL=workers.controller.js.map