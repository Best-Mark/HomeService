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
const typeorm_1 = require("@nestjs/typeorm");
const typeorm_2 = require("typeorm");
const constants_1 = require("../../common/constants");
const biz_exception_1 = require("../../common/responses/biz.exception");
const geo_1 = require("../lbs/utils/geo");
const training_service_1 = require("../training/training.service");
const user_entity_1 = require("../users/entities/user.entity");
const worker_entity_1 = require("./entities/worker.entity");
let WorkersService = class WorkersService {
    workers;
    users;
    training;
    constructor(workers, users, training) {
        this.workers = workers;
        this.users = users;
        this.training = training;
    }
    async register(userId, dto) {
        const existing = await this.workers.findOne({ where: { userId } });
        if (existing)
            throw new biz_exception_1.BizException('你已经完成师傅认证', biz_exception_1.BizCode.FORBIDDEN);
        const cert = await this.training.verifyForRegistration(dto.certificateCode, dto.phone);
        const worker = this.workers.create({
            userId,
            certificateCode: cert.code,
            realName: dto.realName || cert.traineeName,
            skills: dto.skills ?? [],
            idCardEncrypted: dto.idCardEncrypted ?? null,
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
    async updateProfile(userId, patch) {
        const worker = await this.workers.findOne({ where: { userId } });
        if (!worker)
            throw new biz_exception_1.BizException('尚未完成师傅认证', biz_exception_1.BizCode.NOT_FOUND);
        if (patch.realName)
            worker.realName = patch.realName;
        if (patch.skills)
            worker.skills = patch.skills;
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
                meters,
                distanceText: (0, geo_1.formatDistance)(meters),
                etaMinutes: (0, geo_1.estimateEtaMinutes)(meters),
                grid: w.latitude !== null && w.longitude !== null ? (0, geo_1.geoHash)(w.latitude, w.longitude) : null,
            };
        })
            .filter((w) => w.meters <= radiusMeters)
            .sort((a, b) => a.meters - b.meters);
    }
    async findById(id) {
        const worker = await this.workers.findOne({ where: { id } });
        if (!worker)
            throw new biz_exception_1.BizException('师傅不存在', biz_exception_1.BizCode.NOT_FOUND);
        return this.serialize(worker);
    }
    serialize(w) {
        return {
            id: w.id,
            userId: w.userId,
            certificateCode: w.certificateCode,
            realName: w.realName,
            skills: w.skills ?? [],
            rating: Number(w.rating),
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
    __metadata("design:paramtypes", [typeorm_2.Repository,
        typeorm_2.Repository,
        training_service_1.TrainingService])
], WorkersService);
//# sourceMappingURL=workers.service.js.map