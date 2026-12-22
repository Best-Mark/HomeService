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
exports.WorkerServicesController = void 0;
const common_1 = require("@nestjs/common");
const swagger_1 = require("@nestjs/swagger");
const constants_1 = require("../../common/constants");
const public_decorator_1 = require("../../common/decorators/public.decorator");
const roles_decorator_1 = require("../../common/decorators/roles.decorator");
const roles_guard_1 = require("../../common/guards/roles.guard");
const origin_1 = require("../../common/utils/origin");
const worker_service_dto_1 = require("./dto/worker-service.dto");
const worker_services_service_1 = require("./worker-services.service");
let WorkerServicesController = class WorkerServicesController {
    services;
    constructor(services) {
        this.services = services;
    }
    async mine(req) {
        const rows = await this.services.mine(req.user.id);
        return rows.map((row) => ({
            ...row,
            shareUrl: (0, origin_1.requestUrl)(req, `/worker-service/${row.promoCode}`),
        }));
    }
    create(req, dto) {
        return this.services.create(req.user.id, dto);
    }
    update(req, id, dto) {
        return this.services.update(req.user.id, Number(id), dto);
    }
    setStatus(req, id, dto) {
        return this.services.setStatus(req.user.id, Number(id), dto.status);
    }
    remove(req, id) {
        return this.services.remove(req.user.id, Number(id));
    }
    publicList(query) {
        return this.services.publicList(query.serviceType, query.limit ?? 50);
    }
    detail(promoCode) {
        return this.services.publicByCode(promoCode);
    }
};
exports.WorkerServicesController = WorkerServicesController;
__decorate([
    (0, common_1.Get)('mine'),
    (0, swagger_1.ApiOperation)({ summary: '我的推广服务' }),
    __param(0, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], WorkerServicesController.prototype, "mine", null);
__decorate([
    (0, common_1.Post)(),
    (0, swagger_1.ApiOperation)({ summary: '发布推广服务' }),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, worker_service_dto_1.CreateWorkerServiceDto]),
    __metadata("design:returntype", void 0)
], WorkerServicesController.prototype, "create", null);
__decorate([
    (0, common_1.Put)(':id'),
    (0, swagger_1.ApiOperation)({ summary: '编辑推广服务' }),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Param)('id')),
    __param(2, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Number, worker_service_dto_1.UpdateWorkerServiceDto]),
    __metadata("design:returntype", void 0)
], WorkerServicesController.prototype, "update", null);
__decorate([
    (0, common_1.Put)(':id/status'),
    (0, swagger_1.ApiOperation)({ summary: '上架 / 下架' }),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Param)('id')),
    __param(2, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Number, worker_service_dto_1.WorkerServiceStatusDto]),
    __metadata("design:returntype", void 0)
], WorkerServicesController.prototype, "setStatus", null);
__decorate([
    (0, common_1.Delete)(':id'),
    (0, swagger_1.ApiOperation)({ summary: '删除推广服务' }),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Param)('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Number]),
    __metadata("design:returntype", void 0)
], WorkerServicesController.prototype, "remove", null);
__decorate([
    (0, public_decorator_1.Public)(),
    (0, common_1.Get)('public'),
    (0, swagger_1.ApiOperation)({ summary: 'C 端公开服务列表（可按服务类型筛选）' }),
    __param(0, (0, common_1.Query)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [worker_service_dto_1.PublicWorkerServicesQueryDto]),
    __metadata("design:returntype", void 0)
], WorkerServicesController.prototype, "publicList", null);
__decorate([
    (0, public_decorator_1.Public)(),
    (0, common_1.Get)('public/:promoCode'),
    (0, swagger_1.ApiOperation)({ summary: '公开服务分享页数据' }),
    __param(0, (0, common_1.Param)('promoCode')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", void 0)
], WorkerServicesController.prototype, "detail", null);
exports.WorkerServicesController = WorkerServicesController = __decorate([
    (0, swagger_1.ApiTags)('师傅服务推广'),
    (0, common_1.Controller)('worker-services'),
    (0, common_1.UseGuards)(roles_guard_1.RolesGuard),
    (0, roles_decorator_1.Roles)(constants_1.UserRole.WORKER),
    __metadata("design:paramtypes", [worker_services_service_1.WorkerServicesService])
], WorkerServicesController);
//# sourceMappingURL=worker-services.controller.js.map