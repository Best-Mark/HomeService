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
exports.UsersController = void 0;
const common_1 = require("@nestjs/common");
const swagger_1 = require("@nestjs/swagger");
const constants_1 = require("../../common/constants");
const public_decorator_1 = require("../../common/decorators/public.decorator");
const roles_decorator_1 = require("../../common/decorators/roles.decorator");
const roles_guard_1 = require("../../common/guards/roles.guard");
const user_dto_1 = require("./dto/user.dto");
const users_service_1 = require("./users.service");
let UsersController = class UsersController {
    users;
    constructor(users) {
        this.users = users;
    }
    me(req) {
        return this.users.me(req.user.id);
    }
    update(req, dto) {
        return this.users.updateProfile(req.user.id, dto);
    }
    applyRole(req, dto) {
        return this.users.applyRole(req.user.id, dto.role, dto);
    }
    meta() {
        return this.users.meta();
    }
    getConfig(key) {
        return this.users.getConfig(key);
    }
    setConfig(dto) {
        return this.users.setConfig(dto.key, dto.value);
    }
    institutions() {
        return this.users.institutions();
    }
    serviceTypes() {
        return this.users.managedServiceTypes();
    }
    saveServiceTypes(dto) {
        return this.users.saveManagedServiceTypes(dto.items);
    }
};
exports.UsersController = UsersController;
__decorate([
    (0, common_1.Get)('me'),
    (0, swagger_1.ApiOperation)({ summary: '我的账户资料（users 层，与师傅档案分离）' }),
    __param(0, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", void 0)
], UsersController.prototype, "me", null);
__decorate([
    (0, common_1.Put)('me'),
    (0, swagger_1.ApiOperation)({ summary: '更新账户昵称/头像（users 层）' }),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, user_dto_1.UpdateProfileDto]),
    __metadata("design:returntype", void 0)
], UsersController.prototype, "update", null);
__decorate([
    (0, common_1.Post)('apply-role'),
    (0, swagger_1.ApiOperation)({ summary: '申请企业/机构/领班角色（待运营审核）' }),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, user_dto_1.ApplyRoleDto]),
    __metadata("design:returntype", void 0)
], UsersController.prototype, "applyRole", null);
__decorate([
    (0, public_decorator_1.Public)(),
    (0, common_1.Get)('meta'),
    (0, swagger_1.ApiOperation)({ summary: '枚举字典（前端状态值唯一真相源）' }),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", void 0)
], UsersController.prototype, "meta", null);
__decorate([
    (0, common_1.Get)('config/:key'),
    (0, swagger_1.ApiOperation)({ summary: '读取业务配置（后台）' }),
    __param(0, (0, common_1.Param)('key')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", void 0)
], UsersController.prototype, "getConfig", null);
__decorate([
    (0, common_1.Put)('config'),
    (0, swagger_1.ApiOperation)({ summary: '写入业务配置（后台）' }),
    __param(0, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [user_dto_1.SetConfigDto]),
    __metadata("design:returntype", void 0)
], UsersController.prototype, "setConfig", null);
__decorate([
    (0, common_1.Get)('institutions'),
    (0, common_1.UseGuards)(roles_guard_1.RolesGuard),
    (0, roles_decorator_1.Roles)(constants_1.UserRole.ADMIN),
    (0, swagger_1.ApiOperation)({ summary: '后台：培训机构账号列表（批量发证用）' }),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", void 0)
], UsersController.prototype, "institutions", null);
__decorate([
    (0, common_1.Get)('service-types'),
    (0, common_1.UseGuards)(roles_guard_1.RolesGuard),
    (0, roles_decorator_1.Roles)(constants_1.UserRole.ADMIN),
    (0, swagger_1.ApiOperation)({ summary: '后台：服务分类全量列表（含停用项）' }),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", void 0)
], UsersController.prototype, "serviceTypes", null);
__decorate([
    (0, common_1.Put)('service-types'),
    (0, common_1.UseGuards)(roles_guard_1.RolesGuard),
    (0, roles_decorator_1.Roles)(constants_1.UserRole.ADMIN),
    (0, swagger_1.ApiOperation)({ summary: '后台：保存服务分类（启停/排序/增删改）' }),
    __param(0, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [user_dto_1.SaveServiceTypesDto]),
    __metadata("design:returntype", void 0)
], UsersController.prototype, "saveServiceTypes", null);
exports.UsersController = UsersController = __decorate([
    (0, swagger_1.ApiTags)('用户/配置'),
    (0, common_1.Controller)('users'),
    __metadata("design:paramtypes", [users_service_1.UsersService])
], UsersController);
//# sourceMappingURL=users.controller.js.map