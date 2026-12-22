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
const config_1 = require("@nestjs/config");
const typeorm_1 = require("@nestjs/typeorm");
const typeorm_2 = require("typeorm");
const node_crypto_1 = require("node:crypto");
const constants_1 = require("../../common/constants");
const biz_exception_1 = require("../../common/responses/biz.exception");
const crypto_1 = require("../../common/utils/crypto");
const id_1 = require("../../common/utils/id");
const users_service_1 = require("../users/users.service");
const certificate_entity_1 = require("./entities/certificate.entity");
let TrainingService = class TrainingService {
    certificates;
    config;
    users;
    constructor(certificates, config, users) {
        this.certificates = certificates;
        this.config = config;
        this.users = users;
    }
    normalizeSkills(skills) {
        return Array.from(new Set((skills ?? []).map((s) => String(s ?? '').trim()).filter(Boolean)));
    }
    async assertSkillsAllowed(skills) {
        const allowed = new Set((await this.users.serviceTypes()).map((item) => item.key));
        const unknown = skills.filter((skill) => !allowed.has(skill));
        if (unknown.length) {
            throw new biz_exception_1.BizException(`工种未开放或已停用：${unknown.join('、')}，请先在后台启用对应服务分类`);
        }
    }
    async issue(dto) {
        if (dto.score < 60) {
            throw new biz_exception_1.BizException(`考核未通过（${dto.score} 分），低于 60 分不予发证`, biz_exception_1.BizCode.CERT_INVALID);
        }
        const skills = this.normalizeSkills(dto.skills);
        if (!skills.length)
            throw new biz_exception_1.BizException('请选择证书认可的培训工种');
        await this.assertSkillsAllowed(skills);
        const phoneHash = (0, crypto_1.hmac)(dto.traineePhone, this.config.get('auth.jwtSecret'));
        const exists = await this.certificates.findOne({
            where: { traineePhoneHash: phoneHash, institutionId: dto.institutionId },
        });
        if (exists)
            return { code: exists.code, reused: true };
        const cert = this.certificates.create({
            code: (0, id_1.certificateCode)(),
            batchNo: null,
            institutionId: dto.institutionId,
            traineeName: dto.traineeName,
            traineePhoneHash: phoneHash,
            score: dto.score.toFixed(2),
            issuedAt: dto.issuedAt,
            skills,
            status: constants_1.CertificateStatus.ISSUED,
        });
        await this.certificates.save(cert);
        return { code: cert.code, reused: false };
    }
    async issueBatch(dto) {
        const skills = this.normalizeSkills(dto.skills);
        if (!skills.length)
            throw new biz_exception_1.BizException('请选择证书认可的培训工种');
        await this.assertSkillsAllowed(skills);
        const count = Number(dto.count);
        if (!Number.isInteger(count) || count < 1 || count > 200) {
            throw new biz_exception_1.BizException('批量数量须为 1-200 之间的整数');
        }
        const batchNo = `B${Date.now().toString(36).toUpperCase()}${(0, node_crypto_1.randomBytes)(2).toString('hex').toUpperCase()}`;
        const phoneHash = dto.traineePhone
            ? (0, crypto_1.hmac)(dto.traineePhone, this.config.get('auth.jwtSecret'))
            : null;
        const issuedAt = dto.issuedAt || new Date().toISOString().slice(0, 10);
        const score = dto.score != null ? Number(dto.score).toFixed(2) : '100.00';
        const codes = [];
        for (let i = 0; i < count; i += 1) {
            let code = (0, id_1.certificateCode)();
            while (await this.certificates.findOne({ where: { code } }))
                code = (0, id_1.certificateCode)();
            const cert = this.certificates.create({
                code,
                batchNo,
                institutionId: dto.institutionId,
                traineeName: dto.traineeName ?? '',
                traineePhoneHash: phoneHash,
                score,
                issuedAt,
                skills,
                status: constants_1.CertificateStatus.ISSUED,
            });
            await this.certificates.save(cert);
            codes.push(code);
        }
        return { batchNo, count: codes.length, codes, skills };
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
            skills: cert.skills ?? [],
        };
    }
    async certificateByCode(code) {
        return this.certificates.findOne({ where: { code } });
    }
    async skillsOfWorker(workerId) {
        const certs = await this.certificates.find({
            where: { verifiedWorkerId: workerId, status: constants_1.CertificateStatus.VERIFIED },
        });
        return Array.from(new Set(certs.flatMap((cert) => cert.skills ?? [])));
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
    async revoke(id, institutionId) {
        const cert = await this.certificates.findOne({ where: { id } });
        if (!cert)
            throw new biz_exception_1.BizException('证书不存在', biz_exception_1.BizCode.NOT_FOUND);
        if (institutionId != null && cert.institutionId !== institutionId) {
            throw new biz_exception_1.BizException('只能作废本机构发放的证书', biz_exception_1.BizCode.FORBIDDEN);
        }
        if (cert.status === constants_1.CertificateStatus.VERIFIED) {
            throw new biz_exception_1.BizException('已核销证书不能作废，如需撤销请先停用师傅账号');
        }
        if (cert.status === constants_1.CertificateStatus.REVOKED)
            return { id, revoked: false };
        cert.status = constants_1.CertificateStatus.REVOKED;
        await this.certificates.save(cert);
        return { id, revoked: true };
    }
    async listByInstitution(institutionId) {
        return this.certificates.find({
            where: { institutionId },
            order: { createdAt: 'DESC' },
            take: 500,
        });
    }
    async adminList(query) {
        const where = {};
        if (query.institutionId)
            where.institutionId = query.institutionId;
        if (query.batchNo)
            where.batchNo = query.batchNo;
        if (query.status != null)
            where.status = query.status;
        return this.certificates.find({
            where,
            order: { createdAt: 'DESC' },
            take: Math.min(Math.max(Number(query.limit) || 200, 1), 500),
        });
    }
};
exports.TrainingService = TrainingService;
exports.TrainingService = TrainingService = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, typeorm_1.InjectRepository)(certificate_entity_1.Certificate)),
    __metadata("design:paramtypes", [typeorm_2.Repository,
        config_1.ConfigService,
        users_service_1.UsersService])
], TrainingService);
//# sourceMappingURL=training.service.js.map