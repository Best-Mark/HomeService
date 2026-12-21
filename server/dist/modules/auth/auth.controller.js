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
exports.AuthController = void 0;
const common_1 = require("@nestjs/common");
const swagger_1 = require("@nestjs/swagger");
const public_decorator_1 = require("../../common/decorators/public.decorator");
const auth_service_1 = require("./auth.service");
const auth_dto_1 = require("./dto/auth.dto");
let AuthController = class AuthController {
    auth;
    constructor(auth) {
        this.auth = auth;
    }
    wxLogin(dto) {
        return this.auth.wxLogin(dto.code, dto.app, dto.nickname, dto.avatar);
    }
    phoneLogin(dto) {
        return this.auth.phoneLogin(dto.phone, dto.code);
    }
    adminLogin(dto) {
        return this.auth.adminLogin(dto.username, dto.password);
    }
    bindPhone(req, dto) {
        return this.auth.bindPhone(req.user.id, dto.phone, dto.code);
    }
    me(req) {
        return { userId: req.user.id };
    }
};
exports.AuthController = AuthController;
__decorate([
    (0, public_decorator_1.Public)(),
    (0, common_1.Post)('wx/login'),
    (0, common_1.HttpCode)(200),
    (0, swagger_1.ApiOperation)({ summary: '微信小程序登录（code 一次性）' }),
    __param(0, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [auth_dto_1.WxLoginDto]),
    __metadata("design:returntype", void 0)
], AuthController.prototype, "wxLogin", null);
__decorate([
    (0, public_decorator_1.Public)(),
    (0, common_1.Post)('phone/login'),
    (0, common_1.HttpCode)(200),
    (0, swagger_1.ApiOperation)({ summary: '手机号验证码登录' }),
    __param(0, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [auth_dto_1.PhoneLoginDto]),
    __metadata("design:returntype", void 0)
], AuthController.prototype, "phoneLogin", null);
__decorate([
    (0, public_decorator_1.Public)(),
    (0, common_1.Post)('admin/login'),
    (0, common_1.HttpCode)(200),
    (0, swagger_1.ApiOperation)({ summary: '运营后台登录' }),
    __param(0, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [auth_dto_1.AdminLoginDto]),
    __metadata("design:returntype", void 0)
], AuthController.prototype, "adminLogin", null);
__decorate([
    (0, common_1.Post)('bind-phone'),
    (0, common_1.HttpCode)(200),
    (0, swagger_1.ApiOperation)({ summary: '绑定手机号' }),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, auth_dto_1.BindPhoneDto]),
    __metadata("design:returntype", void 0)
], AuthController.prototype, "bindPhone", null);
__decorate([
    (0, common_1.Get)('me'),
    (0, swagger_1.ApiOperation)({ summary: '当前登录用户' }),
    __param(0, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", void 0)
], AuthController.prototype, "me", null);
exports.AuthController = AuthController = __decorate([
    (0, swagger_1.ApiTags)('认证'),
    (0, common_1.Controller)('auth'),
    __metadata("design:paramtypes", [auth_service_1.AuthService])
], AuthController);
//# sourceMappingURL=auth.controller.js.map