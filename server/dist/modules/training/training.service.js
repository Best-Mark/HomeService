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
exports.TrainingService = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const typeorm_2 = require("typeorm");
const constants_1 = require("../../common/constants");
const biz_exception_1 = require("../../common/responses/biz.exception");
const crypto_1 = require("../../common/utils/crypto");
const id_1 = require("../../common/utils/id");
const config_1 = require("@nestjs/config");
const certificate_entity_1 = require("./entities/certificate.entity");
let TrainingService = class TrainingService {
    certificates;
    config;
    constructor(certificates, config) {
        this.certificates = certificates;
        this.config = config;
    }
    async issue(dto) {
        if (dto.score < 60) {
            throw new biz_exception_1.BizException(`考核未通过（${dto.score} 分），低于 60 分不予发证`, biz_exception_1.BizCode.CERT_INVALID);
        }
        const phoneHash = (0, crypto_1.hmac)(dto.traineePhone, this.config.get('auth.jwtSecret'));
        const exists = await this.certificates.findOne({
            where: { traineePhoneHash: phoneHash, institutionId: dto.institutionId },
        });
        if (exists)
            return { code: exists.code, reused: true };
        const cert = this.certificates.create({
            code: (0, id_1.certificateCode)(),
            institutionId: dto.institutionId,
            traineeName: dto.traineeName,
            traineePhoneHash: phoneHash,
            score: dto.score.toFixed(2),
            issuedAt: dto.issuedAt,
            status: constants_1.CertificateStatus.ISSUED,
        });
        await this.certificates.save(cert);
        return { code: cert.code, reused: false };
    }
    async verifyForRegistration(code, phone) {
        const cert = await this.certificates.findOne({ where: { code: code.trim().toUpperCase() } });
        if (!cert)
            throw new biz_exception_1.BizException('结业证书码不存在，请联系培训机构', biz_exception_1.BizCode.CERT_INVALID);
        if (cert.status === constants_1.CertificateStatus.REVOKED) {
            throw new biz_exception_1.BizException('该结业证书已作废', biz_exception_1.BizCode.CERT_INVALID);
        }
        if (cert.status === constants_1.CertificateStatus.VERIFIED) {
            throw new biz_exception_1.BizException('该结业证书已被核销，不能重复注册', biz_exception_1.BizCode.CERT_USED);
        }
        const phoneHash = (0, crypto_1.hmac)(phone, this.config.get('auth.jwtSecret'));
        if (cert.traineePhoneHash && cert.traineePhoneHash !== phoneHash) {
            throw new biz_exception_1.BizException('证书绑定的手机号与当前账号不一致', biz_exception_1.BizCode.CERT_INVALID);
        }
        return {
            code: cert.code,
            traineeName: cert.traineeName,
            score: Number(cert.score),
            issuedAt: cert.issuedAt,
        };
    }
    async consume(code, workerId) {
        const cert = await this.certificates.findOne({ where: { code } });
        if (!cert || cert.status !== constants_1.CertificateStatus.ISSUED) {
            throw new biz_exception_1.BizException('证书无效或已核销', biz_exception_1.BizCode.CERT_INVALID);
        }
        cert.status = constants_1.CertificateStatus.VERIFIED;
        cert.verifiedWorkerId = workerId;
        cert.verifiedAt = new Date();
        await this.certificates.save(cert);
        return { consumed: true };
    }
    async listByInstitution(institutionId) {
        return this.certificates.find({
            where: { institutionId },
            order: { createdAt: 'DESC' },
        });
    }
};
exports.TrainingService = TrainingService;
exports.TrainingService = TrainingService = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, typeorm_1.InjectRepository)(certificate_entity_1.Certificate)),
    __metadata("design:paramtypes", [typeorm_2.Repository,
        config_1.ConfigService])
], TrainingService);
//# sourceMappingURL=training.service.js.map