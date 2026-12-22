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
exports.SiteController = void 0;
const common_1 = require("@nestjs/common");
const swagger_1 = require("@nestjs/swagger");
const biz_exception_1 = require("../../common/responses/biz.exception");
const public_decorator_1 = require("../../common/decorators/public.decorator");
const site_dto_1 = require("./dto/site.dto");
const site_service_1 = require("./site.service");
let SiteController = class SiteController {
    site;
    constructor(site) {
        this.site = site;
    }
    publicConfig(key) {
        return this.site.publicConfig(key);
    }
    get() {
        return this.site.get();
    }
    async save(req, dto) {
        if (!req.user?.roles?.includes('admin')) {
            throw new biz_exception_1.BizException('仅平台运营可执行此操作', biz_exception_1.BizCode.FORBIDDEN);
        }
        return this.site.save(dto);
    }
};
exports.SiteController = SiteController;
__decorate([
    (0, public_decorator_1.Public)(),
    (0, common_1.Get)('public/config/:key'),
    (0, swagger_1.ApiOperation)({ summary: '公开站点配置（匿名可读，白名单）' }),
    __param(0, (0, common_1.Param)('key')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", void 0)
], SiteController.prototype, "publicConfig", null);
__decorate([
    (0, common_1.Get)('system/site'),
    (0, swagger_1.ApiOperation)({ summary: '读取网站管理配置（管理员）' }),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", void 0)
], SiteController.prototype, "get", null);
__decorate([
    (0, common_1.Put)('system/site'),
    (0, swagger_1.ApiOperation)({ summary: '保存网站管理配置并立即重烘 SEO（管理员）' }),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, site_dto_1.UpdateSiteDto]),
    __metadata("design:returntype", Promise)
], SiteController.prototype, "save", null);
exports.SiteController = SiteController = __decorate([
    (0, swagger_1.ApiTags)('网站管理'),
    (0, common_1.Controller)(),
    __metadata("design:paramtypes", [site_service_1.SiteService])
], SiteController);
//# sourceMappingURL=site.controller.js.map