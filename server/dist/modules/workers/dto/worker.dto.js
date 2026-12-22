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
Object.defineProperty(exports, "__esModule", { value: true });
exports.NearbyQuery = exports.LocationDto = exports.WorkerStatusDto = exports.UpdateWorkerDto = exports.ClaimCertificateDto = exports.IdentityOcrDto = exports.IdentityPhotoQuery = exports.VerifyIdentityDto = exports.RegisterWorkerDto = void 0;
const swagger_1 = require("@nestjs/swagger");
const class_transformer_1 = require("class-transformer");
const class_validator_1 = require("class-validator");
const constants_1 = require("../../../common/constants");
class RegisterWorkerDto {
    certificateCode;
    phone;
    realName;
    skills;
    idCard;
}
exports.RegisterWorkerDto = RegisterWorkerDto;
__decorate([
    (0, swagger_1.ApiProperty)({ description: '唯一结业证书码 HT-XXXX-XXXX-XXXX' }),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.IsNotEmpty)(),
    __metadata("design:type", String)
], RegisterWorkerDto.prototype, "certificateCode", void 0);
__decorate([
    (0, swagger_1.ApiProperty)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.IsNotEmpty)(),
    __metadata("design:type", String)
], RegisterWorkerDto.prototype, "phone", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ description: '兼容旧客户端；注册不要求实名，姓名在个人中心确认' }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], RegisterWorkerDto.prototype, "realName", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ type: [String], description: '兼容旧证书；新证书技能以证书为准，可不传' }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsArray)(),
    __metadata("design:type", Array)
], RegisterWorkerDto.prototype, "skills", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ description: '兼容旧客户端；身份证留到个人中心上传照片后确认' }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], RegisterWorkerDto.prototype, "idCard", void 0);
class VerifyIdentityDto {
    realName;
    idCard;
    frontToken;
    backToken;
}
exports.VerifyIdentityDto = VerifyIdentityDto;
__decorate([
    (0, swagger_1.ApiProperty)({ description: '真实姓名（与身份证一致）' }),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.IsNotEmpty)(),
    __metadata("design:type", String)
], VerifyIdentityDto.prototype, "realName", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ description: '18 位身份证号' }),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.IsNotEmpty)(),
    __metadata("design:type", String)
], VerifyIdentityDto.prototype, "idCard", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ description: '人像面证件照 token（选传，仅用于留档）' }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], VerifyIdentityDto.prototype, "frontToken", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ description: '国徽面证件照 token（选传，仅用于留档）' }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], VerifyIdentityDto.prototype, "backToken", void 0);
class IdentityPhotoQuery {
    side;
}
exports.IdentityPhotoQuery = IdentityPhotoQuery;
__decorate([
    (0, swagger_1.ApiProperty)({ enum: ['front', 'back'], description: 'front=人像面，back=国徽面' }),
    (0, class_validator_1.IsIn)(['front', 'back']),
    __metadata("design:type", String)
], IdentityPhotoQuery.prototype, "side", void 0);
class IdentityOcrDto {
    token;
    side;
}
exports.IdentityOcrDto = IdentityOcrDto;
__decorate([
    (0, swagger_1.ApiProperty)({ description: '上传证件照返回的 token' }),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.IsNotEmpty)(),
    __metadata("design:type", String)
], IdentityOcrDto.prototype, "token", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ enum: ['front', 'back'] }),
    (0, class_validator_1.IsIn)(['front', 'back']),
    __metadata("design:type", String)
], IdentityOcrDto.prototype, "side", void 0);
class ClaimCertificateDto {
    certificateCode;
    phone;
}
exports.ClaimCertificateDto = ClaimCertificateDto;
__decorate([
    (0, swagger_1.ApiProperty)({ description: '追加授权的新结业证书码' }),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.IsNotEmpty)(),
    __metadata("design:type", String)
], ClaimCertificateDto.prototype, "certificateCode", void 0);
__decorate([
    (0, swagger_1.ApiProperty)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.IsNotEmpty)(),
    __metadata("design:type", String)
], ClaimCertificateDto.prototype, "phone", void 0);
class UpdateWorkerDto {
    realName;
    skills;
    serviceGrids;
}
exports.UpdateWorkerDto = UpdateWorkerDto;
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], UpdateWorkerDto.prototype, "realName", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsArray)(),
    __metadata("design:type", Array)
], UpdateWorkerDto.prototype, "skills", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsArray)(),
    __metadata("design:type", Array)
], UpdateWorkerDto.prototype, "serviceGrids", void 0);
class WorkerStatusDto {
    status;
}
exports.WorkerStatusDto = WorkerStatusDto;
__decorate([
    (0, swagger_1.ApiProperty)({ enum: [constants_1.WorkerStatus.ONLINE, constants_1.WorkerStatus.RESTING] }),
    (0, class_validator_1.IsIn)([constants_1.WorkerStatus.ONLINE, constants_1.WorkerStatus.RESTING]),
    __metadata("design:type", Number)
], WorkerStatusDto.prototype, "status", void 0);
class LocationDto {
    lat;
    lng;
}
exports.LocationDto = LocationDto;
__decorate([
    (0, class_transformer_1.Type)(() => Number),
    (0, class_validator_1.IsNumber)(),
    __metadata("design:type", Number)
], LocationDto.prototype, "lat", void 0);
__decorate([
    (0, class_transformer_1.Type)(() => Number),
    (0, class_validator_1.IsNumber)(),
    __metadata("design:type", Number)
], LocationDto.prototype, "lng", void 0);
class NearbyQuery {
    lat;
    lng;
    radius;
    skill;
}
exports.NearbyQuery = NearbyQuery;
__decorate([
    (0, class_transformer_1.Type)(() => Number),
    (0, class_validator_1.IsNumber)(),
    __metadata("design:type", Number)
], NearbyQuery.prototype, "lat", void 0);
__decorate([
    (0, class_transformer_1.Type)(() => Number),
    (0, class_validator_1.IsNumber)(),
    __metadata("design:type", Number)
], NearbyQuery.prototype, "lng", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_transformer_1.Type)(() => Number),
    (0, class_validator_1.IsNumber)(),
    __metadata("design:type", Number)
], NearbyQuery.prototype, "radius", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], NearbyQuery.prototype, "skill", void 0);
//# sourceMappingURL=worker.dto.js.map