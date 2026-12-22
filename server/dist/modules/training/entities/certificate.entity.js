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
exports.Certificate = void 0;
const typeorm_1 = require("typeorm");
const constants_1 = require("../../../common/constants");
let Certificate = class Certificate {
    id;
    code;
    batchNo;
    institutionId;
    skills;
    traineeName;
    traineePhoneHash;
    score;
    issuedAt;
    status;
    verifiedWorkerId;
    verifiedAt;
    createdAt;
    updatedAt;
};
exports.Certificate = Certificate;
__decorate([
    (0, typeorm_1.PrimaryGeneratedColumn)(),
    __metadata("design:type", Number)
], Certificate.prototype, "id", void 0);
__decorate([
    (0, typeorm_1.Index)({ unique: true }),
    (0, typeorm_1.Column)({ length: 32, comment: 'HT-XXXX-XXXX-XXXX' }),
    __metadata("design:type", String)
], Certificate.prototype, "code", void 0);
__decorate([
    (0, typeorm_1.Index)(),
    (0, typeorm_1.Column)({ length: 32, nullable: true, comment: '批量发证批次号' }),
    __metadata("design:type", String)
], Certificate.prototype, "batchNo", void 0);
__decorate([
    (0, typeorm_1.Column)({ comment: '发证培训机构（users.id，角色 institution）' }),
    __metadata("design:type", Number)
], Certificate.prototype, "institutionId", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'simple-json', nullable: true, comment: '证书认可的培训工种（师傅技能唯一来源）' }),
    __metadata("design:type", Array)
], Certificate.prototype, "skills", void 0);
__decorate([
    (0, typeorm_1.Column)({ length: 64 }),
    __metadata("design:type", String)
], Certificate.prototype, "traineeName", void 0);
__decorate([
    (0, typeorm_1.Index)(),
    (0, typeorm_1.Column)({ length: 64, nullable: true, comment: '学员手机号 HMAC，用于入职校验' }),
    __metadata("design:type", String)
], Certificate.prototype, "traineePhoneHash", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'decimal', precision: 5, scale: 2 }),
    __metadata("design:type", String)
], Certificate.prototype, "score", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'date' }),
    __metadata("design:type", String)
], Certificate.prototype, "issuedAt", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'tinyint', default: constants_1.CertificateStatus.ISSUED }),
    __metadata("design:type", Number)
], Certificate.prototype, "status", void 0);
__decorate([
    (0, typeorm_1.Column)({ nullable: true, comment: '核销时绑定的师傅档案 id' }),
    __metadata("design:type", Number)
], Certificate.prototype, "verifiedWorkerId", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'datetime', nullable: true }),
    __metadata("design:type", Date)
], Certificate.prototype, "verifiedAt", void 0);
__decorate([
    (0, typeorm_1.CreateDateColumn)(),
    __metadata("design:type", Date)
], Certificate.prototype, "createdAt", void 0);
__decorate([
    (0, typeorm_1.UpdateDateColumn)(),
    __metadata("design:type", Date)
], Certificate.prototype, "updatedAt", void 0);
exports.Certificate = Certificate = __decorate([
    (0, typeorm_1.Entity)('certificates')
], Certificate);
//# sourceMappingURL=certificate.entity.js.map