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
exports.WorkersService = void 0;
const common_1 = require("@nestjs/common");
const config_1 = require("@nestjs/config");
const typeorm_1 = require("@nestjs/typeorm");
const typeorm_2 = require("typeorm");
const constants_1 = require("../../common/constants");
const biz_exception_1 = require("../../common/responses/biz.exception");
const crypto_1 = require("../../common/utils/crypto");
const geo_1 = require("../lbs/utils/geo");
const training_service_1 = require("../training/training.service");
const user_entity_1 = require("../users/entities/user.entity");
const worker_entity_1 = require("./entities/worker.entity");
const worker_favorite_entity_1 = require("./entities/worker-favorite.entity");
const identity_assist_service_1 = require("./identity-assist.service");
const identity_1 = require("./identity");
let WorkersService = class WorkersService {
    workers;
    users;
    favorites;
    training;
    config;
    identityAssist;
    constructor(workers, users, favorites, training, config, identityAssist) {
        this.workers = workers;
        this.users = users;
        this.favorites = favorites;
        this.training = training;
        this.config = config;
        this.identityAssist = identityAssist;
    }
    async assertIdCardUnique(idCardHash, exceptWorkerId) {
        const exists = await this.workers.findOne({ where: { idCardHash } });
        if (exists && exists.id !== exceptWorkerId) {
            throw new biz_exception_1.BizException('该身份证已认证过其他师傅账号，请勿重复注册', biz_exception_1.BizCode.FORBIDDEN);
        }
    }
    idCardFields(idCard) {
        const secret = this.config.get('auth.jwtSecret') ?? '';
        return {
            idCardHash: (0, crypto_1.hmac)(idCard, secret),
            idCardEncrypted: (0, crypto_1.encryptSensitive)(idCard, secret),
            verifiedAt: new Date(),
        };
    }
    async register(userId, dto) {
        const existing = await this.workers.findOne({ where: { userId } });
        if (existing)
            throw new biz_exception_1.BizException('你已经完成师傅认证', biz_exception_1.BizCode.FORBIDDEN);
        const cert = await this.training.verifyForRegistration(dto.certificateCode, dto.phone);
        const skills = cert.skills.length ? cert.skills : (dto.skills ?? []);
        const worker = this.workers.create({
            userId,
            certificateCode: cert.code,
            realName: cert.traineeName?.trim() || '待实名',
            skills,
            status: constants_1.WorkerStatus.RESTING,
        });
        await this.workers.save(worker);
        await this.training.consume(cert.code, worker.id);
        const user = await this.users.findOne({ where: { id: userId } });
        if (user && !user.roles.includes(constants_1.UserRole.WORKER)) {
            user.roles.push(constants_1.UserRole.WORKER);
            await this.users.save(user);
        }
        return this.serialize(worker);
    }
    async me(userId) {
        const worker = await this.workers.findOne({ where: { userId } });
        if (!worker)
            throw new biz_exception_1.BizException('尚未完成师傅认证', biz_exception_1.BizCode.NOT_FOUND);
        return this.serialize(worker);
    }
    async uploadIdentityPhoto(userId, side, file) {
        if (!file?.buffer?.length)
            throw new biz_exception_1.BizException('请选择要上传的证件照', biz_exception_1.BizCode.FORBIDDEN);
        return this.identityAssist.savePhoto(userId, side, file.buffer, file.mimetype);
    }
    async recognizeIdentity(userId, token, side) {
        return this.identityAssist.recognize(userId, token, side);
    }
    async verifyIdentity(userId, dto) {
        const worker = await this.workers.findOne({ where: { userId } });
        if (!worker)
            throw new biz_exception_1.BizException('尚未完成师傅认证', biz_exception_1.BizCode.NOT_FOUND);
        const idCard = (0, identity_1.normalizeIdCard)(dto.idCard);
        const realName = (0, identity_1.normalizeRealName)(dto.realName);
        const cert = await this.training.certificateByCode(worker.certificateCode);
        if (cert?.traineeName?.trim() && cert.traineeName.trim() !== realName) {
            throw new biz_exception_1.BizException('真实姓名与结业证书学员姓名不一致，请联系培训机构', biz_exception_1.BizCode.FORBIDDEN);
        }
        const fields = this.idCardFields(idCard);
        await this.assertIdCardUnique(fields.idCardHash, worker.id);
        const photos = {};
        if (dto.frontToken) {
            this.identityAssist.readPhoto(userId, dto.frontToken, 'front');
            photos.idPhotoFront = dto.frontToken;
        }
        if (dto.backToken) {
            this.identityAssist.readPhoto(userId, dto.backToken, 'back');
            photos.idPhotoBack = dto.backToken;
        }
        Object.assign(worker, fields, photos, { realName });
        await this.workers.save(worker);
        return this.serialize(worker);
    }
    async claimCertificate(userId, dto) {
        const worker = await this.workers.findOne({ where: { userId } });
        if (!worker)
            throw new biz_exception_1.BizException('尚未完成师傅认证', biz_exception_1.BizCode.NOT_FOUND);
        const cert = await this.training.verifyForRegistration(dto.certificateCode, dto.phone);
        if (!cert.skills.length)
            throw new biz_exception_1.BizException('该证书未绑定培训工种，无法追加技能');
        await this.training.consume(cert.code, worker.id);
        const merged = Array.from(new Set([...(worker.skills ?? []), ...cert.skills]));
        worker.skills = merged;
        await this.workers.save(worker);
        return this.serialize(worker);
    }
    async updateProfile(userId, patch) {
        const worker = await this.workers.findOne({ where: { userId } });
        if (!worker)
            throw new biz_exception_1.BizException('尚未完成师傅认证', biz_exception_1.BizCode.NOT_FOUND);
        if (patch.realName)
            worker.realName = patch.realName;
        if (patch.skills) {
            const allowed = await this.training.skillsOfWorker(worker.id);
            if (allowed.length) {
                const extra = patch.skills.filter((skill) => !allowed.includes(skill));
                if (extra.length) {
                    throw new biz_exception_1.BizException(`技能「${extra.join('、')}」不在结业证书授权范围内，请先完成对应工种培训`, biz_exception_1.BizCode.FORBIDDEN);
                }
            }
            worker.skills = patch.skills;
        }
        if (patch.serviceGrids)
            worker.serviceGrids = patch.serviceGrids;
        await this.workers.save(worker);
        return this.serialize(worker);
    }
    async setStatus(userId, status) {
        const worker = await this.workers.findOne({ where: { userId } });
        if (!worker)
            throw new biz_exception_1.BizException('尚未完成师傅认证', biz_exception_1.BizCode.NOT_FOUND);
        worker.status = status;
        await this.workers.save(worker);
        return { status: worker.status };
    }
    async reportLocation(userId, lat, lng) {
        const worker = await this.workers.findOne({ where: { userId } });
        if (!worker)
            throw new biz_exception_1.BizException('尚未完成师傅认证', biz_exception_1.BizCode.NOT_FOUND);
        worker.latitude = lat;
        worker.longitude = lng;
        worker.locationUpdatedAt = new Date();
        const grids = worker.serviceGrids ?? [];
        const grid = (0, geo_1.geoHash)(lat, lng, 7);
        if (!grids.includes(grid)) {
            worker.serviceGrids = [...grids, grid].slice(-20);
        }
        await this.workers.save(worker);
        return { grid, reportedAt: worker.locationUpdatedAt };
    }
    async markCompleted(workerId) {
        await this.workers.increment({ id: workerId }, 'completedOrders', 1);
    }
    async setReviewStats(workerId, rating, reviewCount) {
        const worker = await this.workers.findOne({ where: { id: workerId } });
        if (!worker)
            throw new biz_exception_1.BizException('师傅不存在', biz_exception_1.BizCode.NOT_FOUND);
        worker.rating = rating.toFixed(2);
        worker.reviewCount = reviewCount;
        await this.workers.save(worker);
        return this.serialize(worker);
    }
    async findNearby(lat, lng, radiusMeters = 5000, skill) {
        const workers = await this.workers.find({ where: { status: constants_1.WorkerStatus.ONLINE } });
        return workers
            .filter((w) => (skill ? (w.skills ?? []).includes(skill) : true))
            .map((w) => {
            const meters = w.latitude !== null && w.longitude !== null
                ? Math.round((0, geo_1.haversine)(lat, lng, w.latitude, w.longitude))
                : Number.MAX_SAFE_INTEGER;
            return {
                id: w.id,
                name: w.realName,
                skills: w.skills ?? [],
                rating: Number(w.rating),
                completedOrders: w.completedOrders,
                reviewCount: w.reviewCount ?? 0,
                meters,
                distanceText: (0, geo_1.formatDistance)(meters),
                etaMinutes: (0, geo_1.estimateEtaMinutes)(meters),
                grid: w.latitude !== null && w.longitude !== null ? (0, geo_1.geoHash)(w.latitude, w.longitude) : null,
            };
        })
            .filter((w) => w.meters <= radiusMeters)
            .sort((a, b) => {
            const scoreA = a.rating * 10 - a.meters / 1000;
            const scoreB = b.rating * 10 - b.meters / 1000;
            return scoreB - scoreA;
        });
    }
    async findById(id) {
        const worker = await this.workers.findOne({ where: { id } });
        if (!worker)
            throw new biz_exception_1.BizException('师傅不存在', biz_exception_1.BizCode.NOT_FOUND);
        return this.serialize(worker);
    }
    async favorite(userId, workerId) {
        const worker = await this.workers.findOne({ where: { id: workerId } });
        if (!worker)
            throw new biz_exception_1.BizException('师傅不存在', biz_exception_1.BizCode.NOT_FOUND);
        const exists = await this.favorites.findOne({ where: { userId, workerId } });
        if (!exists) {
            await this.favorites.save(this.favorites.create({ userId, workerId }));
        }
        return { workerId, favorited: true, fans: await this.favorites.count({ where: { workerId } }) };
    }
    async unfavorite(userId, workerId) {
        await this.favorites.delete({ userId, workerId });
        return { workerId, favorited: false, fans: await this.favorites.count({ where: { workerId } }) };
    }
    async myFavorites(userId) {
        const rows = await this.favorites.find({ where: { userId }, order: { createdAt: 'DESC' } });
        if (!rows.length)
            return [];
        const ids = rows.map((r) => r.workerId);
        const workers = await this.workers.findByIds(ids);
        const byId = new Map(workers.map((w) => [w.id, w]));
        return rows
            .map((r) => byId.get(r.workerId))
            .filter((w) => !!w)
            .map((w) => this.serialize(w));
    }
    async favoriteStatus(userId, workerId) {
        const worker = await this.workers.findOne({ where: { id: workerId } });
        if (!worker)
            throw new biz_exception_1.BizException('师傅不存在', biz_exception_1.BizCode.NOT_FOUND);
        const favorited = !!(await this.favorites.findOne({ where: { userId, workerId } }));
        return { workerId, favorited, fans: await this.favorites.count({ where: { workerId } }) };
    }
    async fansCount(workerId) {
        return { workerId, fans: await this.favorites.count({ where: { workerId } }) };
    }
    serialize(w) {
        let idCardMasked = '';
        if (w.idCardHash) {
            const secret = this.config.get('auth.jwtSecret') ?? '';
            idCardMasked = (0, crypto_1.maskIdCard)((0, crypto_1.decryptSensitive)(w.idCardEncrypted ?? '', secret));
        }
        return {
            id: w.id,
            userId: w.userId,
            certificateCode: w.certificateCode,
            realName: w.realName,
            idCardMasked,
            identityVerified: !!w.idCardHash,
            verifiedAt: w.verifiedAt,
            identityPhotos: { front: !!w.idPhotoFront, back: !!w.idPhotoBack },
            skills: w.skills ?? [],
            rating: Number(w.rating),
            reviewCount: w.reviewCount ?? 0,
            completedOrders: w.completedOrders,
            status: w.status,
            latitude: w.latitude,
            longitude: w.longitude,
            createdAt: w.createdAt,
        };
    }
};
exports.WorkersService = WorkersService;
exports.WorkersService = WorkersService = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, typeorm_1.InjectRepository)(worker_entity_1.Worker)),
    __param(1, (0, typeorm_1.InjectRepository)(user_entity_1.User)),
    __param(2, (0, typeorm_1.InjectRepository)(worker_favorite_entity_1.WorkerFavorite)),
    __metadata("design:paramtypes", [typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository,
        training_service_1.TrainingService,
        config_1.ConfigService,
        identity_assist_service_1.IdentityAssistService])
], WorkersService);
//# sourceMappingURL=workers.service.js.map