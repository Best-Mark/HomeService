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
const public_decorator_1 = require("../../common/decorators/public.decorator");
const class_validator_1 = require("class-validator");
const training_service_1 = require("./training.service");
class IssueCertificateDtoInput {
    institutionId;
    traineeName;
    traineePhone;
    score;
    issuedAt;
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
let TrainingController = class TrainingController {
    training;
    constructor(training) {
        this.training = training;
    }
    issue(req, dto) {
        return this.training.issue({ ...dto, institutionId: req.user.id });
    }
    verify(dto) {
        return this.training.verifyForRegistration(dto.code, dto.phone);
    }
    mine(req) {
        return this.training.listByInstitution(req.user.id);
    }
};
exports.TrainingController = TrainingController;
__decorate([
    (0, common_1.Post)('certificates'),
    (0, swagger_1.ApiOperation)({ summary: '培训机构录入成绩并发证（≥60 分）' }),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, IssueCertificateDtoInput]),
    __metadata("design:returntype", void 0)
], TrainingController.prototype, "issue", null);
__decorate([
    (0, public_decorator_1.Public)(),
    (0, common_1.Post)('certificates/verify'),
    (0, swagger_1.ApiOperation)({ summary: '注册前校验结业证书码（匿名可用）' }),
    __param(0, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [VerifyDto]),
    __metadata("design:returntype", void 0)
], TrainingController.prototype, "verify", null);
__decorate([
    (0, common_1.Get)('certificates/mine'),
    (0, swagger_1.ApiOperation)({ summary: '我所在机构发放的证书列表' }),
    __param(0, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", void 0)
], TrainingController.prototype, "mine", null);
exports.TrainingController = TrainingController = __decorate([
    (0, swagger_1.ApiTags)('培训准入'),
    (0, common_1.Controller)('training'),
    __metadata("design:paramtypes", [training_service_1.TrainingService])
], TrainingController);
//# sourceMappingURL=training.controller.js.map