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
exports.WorkerServicesService = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const typeorm_2 = require("typeorm");
const constants_1 = require("../../common/constants");
const biz_exception_1 = require("../../common/responses/biz.exception");
const id_1 = require("../../common/utils/id");
const users_service_1 = require("../users/users.service");
const workers_service_1 = require("../workers/workers.service");
const worker_service_entity_1 = require("./entities/worker-service.entity");
let WorkerServicesService = class WorkerServicesService {
    services;
    workers;
    users;
    constructor(services, workers, users) {
        this.services = services;
        this.workers = workers;
        this.users = users;
    }
    async mine(userId) {
        const worker = await this.workers.me(userId);
        const rows = await this.services.find({
            where: { workerId: worker.id },
            order: { updatedAt: 'DESC' },
        });
        return rows.map((row) => this.serialize(row));
    }
    async create(userId, dto) {
        const worker = await this.workers.me(userId);
        const serviceType = await this.users.assertServiceType(dto.serviceType);
        let promoCode = (0, id_1.inviteCode)(10);
        while (await this.services.findOne({ where: { promoCode } }))
            promoCode = (0, id_1.inviteCode)(10);
        const row = this.services.create({
            workerId: worker.id,
            title: dto.title.trim(),
            serviceType,
            description: dto.description?.trim() || null,
            price: Number(dto.price).toFixed(2),
            durationHours: dto.durationHours ?? 1,
            coverUrl: dto.coverUrl?.trim() || null,
            promoCode,
            status: constants_1.WorkerServiceStatus.ONLINE,
            viewCount: 0,
            orderCount: 0,
        });
        await this.services.save(row);
        return this.serialize(row);
    }
    async update(userId, id, dto) {
        const row = await this.owned(userId, id);
        if (dto.title !== undefined)
            row.title = dto.title.trim();
        if (dto.serviceType !== undefined)
            row.serviceType = await this.users.assertServiceType(dto.serviceType);
        if (dto.description !== undefined)
            row.description = dto.description.trim() || null;
        if (dto.price !== undefined)
            row.price = Number(dto.price).toFixed(2);
        if (dto.durationHours !== undefined)
            row.durationHours = dto.durationHours;
        if (dto.coverUrl !== undefined)
            row.coverUrl = dto.coverUrl.trim() || null;
        await this.services.save(row);
        return this.serialize(row);
    }
    async setStatus(userId, id, status) {
        const row = await this.owned(userId, id);
        row.status = status;
        await this.services.save(row);
        return this.serialize(row);
    }
    async remove(userId, id) {
        const row = await this.owned(userId, id);
        await this.services.remove(row);
        return { id, removed: true };
    }
    async publicList(serviceType, limit = 50) {
        const type = serviceType?.trim();
        const rows = await this.services.find({
            where: {
                status: constants_1.WorkerServiceStatus.ONLINE,
                ...(type ? { serviceType: type } : {}),
            },
            order: { updatedAt: 'DESC' },
            take: Math.min(Math.max(Number(limit) || 50, 1), 50),
        });
        const workers = new Map();
        const result = [];
        for (const row of rows) {
            if (!workers.has(row.workerId)) {
                try {
                    workers.set(row.workerId, await this.workers.findById(row.workerId));
                }
                catch {
                    workers.set(row.workerId, null);
                }
            }
            const worker = workers.get(row.workerId);
            if (!worker)
                continue;
            result.push({
                id: row.id,
                title: row.title,
                serviceType: row.serviceType,
                description: row.description,
                price: Number(row.price),
                durationHours: row.durationHours,
                coverUrl: row.coverUrl,
                promoCode: row.promoCode,
                worker: {
                    name: worker.realName,
                    rating: worker.rating,
                    completedOrders: worker.completedOrders,
                    skills: worker.skills,
                },
            });
        }
        return result;
    }
    async publicByCode(promoCode) {
        const row = await this.services.findOne({ where: { promoCode: promoCode.trim().toUpperCase() } });
        if (!row)
            throw new biz_exception_1.BizException('推广链接不存在', biz_exception_1.BizCode.NOT_FOUND);
        row.viewCount += 1;
        await this.services.save(row);
        const worker = await this.workers.findById(row.workerId);
        return {
            id: row.id,
            title: row.title,
            serviceType: row.serviceType,
            description: row.description,
            price: Number(row.price),
            durationHours: row.durationHours,
            coverUrl: row.coverUrl,
            promoCode: row.promoCode,
            status: row.status,
            worker: {
                name: worker.realName,
                rating: worker.rating,
                completedOrders: worker.completedOrders,
                skills: worker.skills,
            },
        };
    }
    async owned(userId, id) {
        const worker = await this.workers.me(userId);
        const row = await this.services.findOne({ where: { id } });
        if (!row || row.workerId !== worker.id) {
            throw new biz_exception_1.BizException('服务不存在或不属于你', biz_exception_1.BizCode.FORBIDDEN);
        }
        return row;
    }
    serialize(row) {
        return {
            id: row.id,
            title: row.title,
            serviceType: row.serviceType,
            description: row.description,
            price: Number(row.price),
            durationHours: row.durationHours,
            coverUrl: row.coverUrl,
            promoCode: row.promoCode,
            status: row.status,
            viewCount: row.viewCount,
            orderCount: row.orderCount,
            createdAt: row.createdAt,
            updatedAt: row.updatedAt,
        };
    }
};
exports.WorkerServicesService = WorkerServicesService;
exports.WorkerServicesService = WorkerServicesService = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, typeorm_1.InjectRepository)(worker_service_entity_1.WorkerService)),
    __metadata("design:paramtypes", [typeorm_2.Repository,
        workers_service_1.WorkersService,
        users_service_1.UsersService])
], WorkerServicesService);
//# sourceMappingURL=worker-services.service.js.map