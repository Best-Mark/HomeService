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
exports.SystemController = void 0;
const common_1 = require("@nestjs/common");
const config_1 = require("@nestjs/config");
const swagger_1 = require("@nestjs/swagger");
const biz_exception_1 = require("../../common/responses/biz.exception");
const self_heal_service_1 = require("./self-heal.service");
const update_service_1 = require("./update.service");
let SystemController = class SystemController {
    heal;
    update;
    config;
    constructor(heal, update, config) {
        this.heal = heal;
        this.update = update;
        this.config = config;
    }
    async health() {
        const [lastHeal, logs] = await Promise.all([this.heal.lastHeal(), this.heal.getLogs(30)]);
        return {
            lastHeal,
            logs,
            uptimeSeconds: Math.floor(process.uptime()),
            now: new Date().toISOString(),
        };
    }
    logs(body) {
        return this.heal.getLogs(body?.limit ?? 50, body?.kind);
    }
    async triggerHeal(req) {
        this.assertAdmin(req);
        return this.heal.heal('manual');
    }
    updateStatus() {
        return this.update.status();
    }
    checkUpdate(req) {
        this.assertAdmin(req);
        return this.update.checkLatest();
    }
    async runUpdate(req, body) {
        this.assertAdmin(req);
        if (!this.update.enabled) {
            throw new biz_exception_1.BizException('系统更新未开启，请在 .env 设置 UPDATE_ENABLED=true', biz_exception_1.BizCode.FORBIDDEN);
        }
        const expected = this.config.get('system.updateToken');
        if (!expected) {
            throw new biz_exception_1.BizException('服务端未配置 UPDATE_TOKEN，拒绝执行更新', biz_exception_1.BizCode.FORBIDDEN);
        }
        if (!body?.token || body.token !== expected) {
            throw new biz_exception_1.BizException('更新令牌错误', biz_exception_1.BizCode.FORBIDDEN);
        }
        return this.update.run();
    }
    assertAdmin(req) {
        if (!req.user?.roles?.includes('admin')) {
            throw new biz_exception_1.BizException('仅平台运营可执行此操作', biz_exception_1.BizCode.FORBIDDEN);
        }
    }
};
exports.SystemController = SystemController;
__decorate([
    (0, common_1.Get)('health'),
    (0, swagger_1.ApiOperation)({ summary: '自愈状态（最近自愈结果 + 系统日志）' }),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", Promise)
], SystemController.prototype, "health", null);
__decorate([
    (0, common_1.Get)('logs'),
    (0, swagger_1.ApiOperation)({ summary: '系统事件日志（heal/update/check/recover）' }),
    __param(0, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", void 0)
], SystemController.prototype, "logs", null);
__decorate([
    (0, common_1.Post)('heal'),
    (0, swagger_1.ApiOperation)({ summary: '手动触发自愈' }),
    __param(0, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], SystemController.prototype, "triggerHeal", null);
__decorate([
    (0, common_1.Get)('update/status'),
    (0, swagger_1.ApiOperation)({ summary: '系统更新状态' }),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", void 0)
], SystemController.prototype, "updateStatus", null);
__decorate([
    (0, common_1.Post)('update/check'),
    (0, swagger_1.ApiOperation)({ summary: '检查最新版本' }),
    __param(0, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", void 0)
], SystemController.prototype, "checkUpdate", null);
__decorate([
    (0, common_1.Post)('update/run'),
    (0, swagger_1.ApiOperation)({ summary: '执行系统更新（拉取→构建→重启）' }),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Object]),
    __metadata("design:returntype", Promise)
], SystemController.prototype, "runUpdate", null);
exports.SystemController = SystemController = __decorate([
    (0, swagger_1.ApiTags)('系统运维'),
    (0, common_1.Controller)('system'),
    __metadata("design:paramtypes", [self_heal_service_1.SelfHealService,
        update_service_1.UpdateService,
        config_1.ConfigService])
], SystemController);
//# sourceMappingURL=system.controller.js.map