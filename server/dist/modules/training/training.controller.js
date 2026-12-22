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
exports.TrainingController = void 0;
const common_1 = require("@nestjs/common");
const swagger_1 = require("@nestjs/swagger");
const constants_1 = require("../../common/constants");
const public_decorator_1 = require("../../common/decorators/public.decorator");
const roles_decorator_1 = require("../../common/decorators/roles.decorator");
const roles_guard_1 = require("../../common/guards/roles.guard");
const class_validator_1 = require("class-validator");
const training_service_1 = require("./training.service");
class IssueCertificateDtoInput {
    institutionId;
    traineeName;
    traineePhone;
    score;
    issuedAt;
    skills;
}
__decorate([
    (0, class_validator_1.IsNumber)(),
    __metadata("design:type", Number)
], IssueCertificateDtoInput.prototype, "institutionId", void 0);
__decorate([
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.IsNotEmpty)(),
    __metadata("design:type", String)
], IssueCertificateDtoInput.prototype, "traineeName", void 0);
__decorate([
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.IsNotEmpty)(),
    __metadata("design:type", String)
], IssueCertificateDtoInput.prototype, "traineePhone", void 0);
__decorate([
    (0, class_validator_1.IsNumber)(),
    (0, class_validator_1.Min)(0),
    (0, class_validator_1.Max)(100),
    __metadata("design:type", Number)
], IssueCertificateDtoInput.prototype, "score", void 0);
__decorate([
    (0, class_validator_1.IsDateString)(),
    __metadata("design:type", String)
], IssueCertificateDtoInput.prototype, "issuedAt", void 0);
__decorate([
    (0, class_validator_1.IsArray)(),
    (0, class_validator_1.ArrayMaxSize)(20),
    (0, class_validator_1.IsString)({ each: true }),
    __metadata("design:type", Array)
], IssueCertificateDtoInput.prototype, "skills", void 0);
class BatchIssueDtoInput {
    institutionId;
    skills;
    count;
    score;
    issuedAt;
    traineeName;
    traineePhone;
}
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsNumber)(),
    __metadata("design:type", Number)
], BatchIssueDtoInput.prototype, "institutionId", void 0);
__decorate([
    (0, class_validator_1.IsArray)(),
    (0, class_validator_1.ArrayMaxSize)(20),
    (0, class_validator_1.IsString)({ each: true }),
    __metadata("design:type", Array)
], BatchIssueDtoInput.prototype, "skills", void 0);
__decorate([
    (0, class_validator_1.IsInt)(),
    (0, class_validator_1.Min)(1),
    (0, class_validator_1.Max)(200),
    __metadata("design:type", Number)
], BatchIssueDtoInput.prototype, "count", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsNumber)(),
    (0, class_validator_1.Min)(0),
    (0, class_validator_1.Max)(100),
    __metadata("design:type", Number)
], BatchIssueDtoInput.prototype, "score", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsDateString)(),
    __metadata("design:type", String)
], BatchIssueDtoInput.prototype, "issuedAt", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], BatchIssueDtoInput.prototype, "traineeName", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], BatchIssueDtoInput.prototype, "traineePhone", void 0);
class VerifyDto {
    code;
    phone;
}
__decorate([
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.IsNotEmpty)(),
    __metadata("design:type", String)
], VerifyDto.prototype, "code", void 0);
__decorate([
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.IsNotEmpty)(),
    __metadata("design:type", String)
], VerifyDto.prototype, "phone", void 0);
class CertificateListQuery {
    institutionId;
    batchNo;
    status;
    limit;
}
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsNumber)(),
    __metadata("design:type", Number)
], CertificateListQuery.prototype, "institutionId", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], CertificateListQuery.prototype, "batchNo", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsIn)([constants_1.CertificateStatus.ISSUED, constants_1.CertificateStatus.VERIFIED, constants_1.CertificateStatus.REVOKED]),
    __metadata("design:type", Number)
], CertificateListQuery.prototype, "status", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsInt)(),
    (0, class_validator_1.Min)(1),
    (0, class_validator_1.Max)(500),
    __metadata("design:type", Number)
], CertificateListQuery.prototype, "limit", void 0);
let TrainingController = class TrainingController {
    training;
    constructor(training) {
        this.training = training;
    }
    issue(req, dto) {
        const institutionId = req.user.roles.includes(constants_1.UserRole.ADMIN) && dto.institutionId
            ? dto.institutionId
            : req.user.id;
        return this.training.issue({ ...dto, institutionId });
    }
    issueBatch(req, dto) {
        const institutionId = req.user.roles.includes(constants_1.UserRole.ADMIN) && dto.institutionId
            ? dto.institutionId
            : req.user.id;
        return this.training.issueBatch({ ...dto, institutionId });
    }
    verify(dto) {
        return this.training.verifyForRegistration(dto.code, dto.phone);
    }
    mine(req) {
        return this.training.listByInstitution(req.user.id);
    }
    list(query) {
        return this.training.adminList(query);
    }
    revoke(req, id) {
        const institutionId = req.user.roles.includes(constants_1.UserRole.ADMIN) ? undefined : req.user.id;
        return this.training.revoke(Number(id), institutionId);
    }
};
exports.TrainingController = TrainingController;
__decorate([
    (0, common_1.Post)('certificates'),
    (0, roles_decorator_1.Roles)(constants_1.UserRole.INSTITUTION, constants_1.UserRole.ADMIN),
    (0, swagger_1.ApiOperation)({ summary: '培训机构录入成绩并发证（≥60 分，绑定工种）' }),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, IssueCertificateDtoInput]),
    __metadata("design:returntype", void 0)
], TrainingController.prototype, "issue", null);
__decorate([
    (0, common_1.Post)('certificates/batch'),
    (0, roles_decorator_1.Roles)(constants_1.UserRole.INSTITUTION, constants_1.UserRole.ADMIN),
    (0, swagger_1.ApiOperation)({ summary: '按培训工种批量生成结业证书码（1-200 张）' }),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, BatchIssueDtoInput]),
    __metadata("design:returntype", void 0)
], TrainingController.prototype, "issueBatch", null);
__decorate([
    (0, public_decorator_1.Public)(),
    (0, common_1.Post)('certificates/verify'),
    (0, swagger_1.ApiOperation)({ summary: '注册前校验结业证书码（匿名可用，返回证书认可工种）' }),
    __param(0, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [VerifyDto]),
    __metadata("design:returntype", void 0)
], TrainingController.prototype, "verify", null);
__decorate([
    (0, common_1.Get)('certificates/mine'),
    (0, roles_decorator_1.Roles)(constants_1.UserRole.INSTITUTION, constants_1.UserRole.ADMIN),
    (0, swagger_1.ApiOperation)({ summary: '我所在机构发放的证书列表' }),
    __param(0, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", void 0)
], TrainingController.prototype, "mine", null);
__decorate([
    (0, common_1.Get)('certificates'),
    (0, roles_decorator_1.Roles)(constants_1.UserRole.ADMIN),
    (0, swagger_1.ApiOperation)({ summary: '运营后台：证书列表（按机构/批次/状态筛选）' }),
    __param(0, (0, common_1.Query)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [CertificateListQuery]),
    __metadata("design:returntype", void 0)
], TrainingController.prototype, "list", null);
__decorate([
    (0, common_1.Post)('certificates/:id/revoke'),
    (0, roles_decorator_1.Roles)(constants_1.UserRole.INSTITUTION, constants_1.UserRole.ADMIN),
    (0, swagger_1.ApiOperation)({ summary: '作废未核销证书（机构只能作废本机构发放的）' }),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Param)('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Number]),
    __metadata("design:returntype", void 0)
], TrainingController.prototype, "revoke", null);
exports.TrainingController = TrainingController = __decorate([
    (0, swagger_1.ApiTags)('培训准入'),
    (0, common_1.Controller)('training'),
    (0, common_1.UseGuards)(roles_guard_1.RolesGuard),
    __metadata("design:paramtypes", [training_service_1.TrainingService])
], TrainingController);
//# sourceMappingURL=training.controller.js.map