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
exports.OrdersService = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const typeorm_2 = require("typeorm");
const constants_1 = require("../../common/constants");
const biz_exception_1 = require("../../common/responses/biz.exception");
const id_1 = require("../../common/utils/id");
const geo_1 = require("../lbs/utils/geo");
const lbs_service_1 = require("../lbs/lbs.service");
const users_service_1 = require("../users/users.service");
const workers_service_1 = require("../workers/workers.service");
const order_entity_1 = require("./entities/order.entity");
let OrdersService = class OrdersService {
    orders;
    lbs;
    users;
    workers;
    constructor(orders, lbs, users, workers) {
        this.orders = orders;
        this.lbs = lbs;
        this.users = users;
        this.workers = workers;
    }
    async createRetail(customerId, dto) {
        const order = this.orders.create({
            orderNo: (0, id_1.bizNo)('HS'),
            type: constants_1.OrderType.RETAIL,
            customerId,
            serviceType: dto.serviceType,
            description: dto.description ?? null,
            amount: dto.amount.toFixed(2),
            status: constants_1.OrderStatus.PENDING_PAYMENT,
            paymentStatus: constants_1.PaymentStatus.PENDING,
            serviceAt: dto.serviceAt ?? null,
            durationHours: dto.durationHours ?? null,
            address: dto.address ?? null,
            latitude: dto.latitude ?? null,
            longitude: dto.longitude ?? null,
            attachments: dto.attachments ?? null,
        });
        await this.orders.save(order);
        return this.serialize(order);
    }
    async publishLead(customerId, dto) {
        const order = this.orders.create({
            orderNo: (0, id_1.bizNo)('LD'),
            type: constants_1.OrderType.RETAIL,
            customerId,
            serviceType: dto.serviceType,
            description: dto.description ?? null,
            amount: dto.amount.toFixed(2),
            status: constants_1.OrderStatus.MATCHING,
            paymentStatus: constants_1.PaymentStatus.PENDING,
            serviceAt: dto.serviceAt ?? null,
            durationHours: dto.durationHours ?? null,
            address: dto.address ?? null,
            latitude: dto.latitude ?? null,
            longitude: dto.longitude ?? null,
            attachments: dto.attachments ?? null,
        });
        await this.orders.save(order);
        return this.serialize(order);
    }
    async hall(workerId, lat, lng, radiusMeters = 5000, skill) {
        const qb = this.orders
            .createQueryBuilder('o')
            .where('o.status IN (:...statuses)', {
            statuses: [constants_1.OrderStatus.PAID, constants_1.OrderStatus.MATCHING],
        })
            .andWhere('o.workerId IS NULL');
        if (skill)
            qb.andWhere('o.serviceType = :skill', { skill });
        const orders = await qb.orderBy('o.createdAt', 'DESC').limit(100).getMany();
        return orders
            .map((o) => {
            let meters = Number.MAX_SAFE_INTEGER;
            if (o.latitude !== null && o.longitude !== null) {
                meters = Math.round((0, geo_1.haversine)(lat, lng, o.latitude, o.longitude));
            }
            return {
                id: o.id,
                orderNo: o.orderNo,
                serviceType: o.serviceType,
                summary: (o.description ?? '').slice(0, 60),
                amount: Number(o.amount),
                serviceAt: o.serviceAt,
                address: o.address ? o.address.slice(0, 12) + '…' : null,
                meters,
                distanceText: this.lbs.distance({ lat, lng }, { lat: o.latitude ?? lat, lng: o.longitude ?? lng }).text,
                tags: [
                    ...(meters <= 1000 ? ['距离很近'] : []),
                    ...(skill && o.serviceType === skill ? ['技能高度匹配'] : []),
                ],
            };
        })
            .filter((o) => o.meters <= radiusMeters)
            .sort((a, b) => a.meters - b.meters);
    }
    async recommend(orderId) {
        const order = await this.orders.findOne({ where: { id: orderId } });
        if (!order)
            throw new biz_exception_1.BizException('订单不存在', biz_exception_1.BizCode.NOT_FOUND);
        if (!order.latitude || !order.longitude) {
            throw new biz_exception_1.BizException('订单缺少服务地址坐标，请先完成地图定位', biz_exception_1.BizCode.OUT_OF_RANGE);
        }
        const configured = await this.users.getConfig('lbs_default_radius_m', '5000');
        const radius = Number(configured ?? 5000);
        const nearby = await this.workers.findNearby(order.latitude, order.longitude, radius, order.serviceType);
        return nearby
            .map((w) => {
            const skillScore = (w.skills ?? []).includes(order.serviceType) ? 40 : 10;
            const distanceScore = Math.max(0, 30 - (w.meters / 1000) * 3);
            const ratingScore = Math.min(30, w.rating * 6);
            return {
                workerId: w.id,
                name: w.name,
                rating: w.rating,
                distanceText: w.distanceText,
                score: Math.round(skillScore + distanceScore + ratingScore),
                reasons: [
                    ...(skillScore === 40 ? ['技能高度匹配'] : []),
                    ...(w.meters <= 1000 ? ['距离很近'] : []),
                    ...(w.rating >= 4.8 ? ['历史评分高'] : []),
                ],
            };
        })
            .sort((a, b) => b.score - a.score)
            .slice(0, 10);
    }
    async accept(orderId, workerId) {
        const maxConcurrent = Number((await this.users.getConfig('max_concurrent_orders', '5')) ?? 5);
        return this.orders.manager.transaction(async (manager) => {
            const order = await manager.findOne(order_entity_1.Order, { where: { id: orderId } });
            if (!order)
                throw new biz_exception_1.BizException('订单不存在', biz_exception_1.BizCode.NOT_FOUND);
            if (order.workerId)
                throw new biz_exception_1.BizException('手慢了，该订单已被其他师傅接走', biz_exception_1.BizCode.GRAB_FAILED);
            if (![constants_1.OrderStatus.PAID, constants_1.OrderStatus.MATCHING].includes(order.status)) {
                throw new biz_exception_1.BizException('订单当前状态不可接单', biz_exception_1.BizCode.ORDER_STATE);
            }
            if (order.serviceAt) {
                const conflict = await manager
                    .createQueryBuilder(order_entity_1.Order, 'o')
                    .where('o.workerId = :workerId', { workerId })
                    .andWhere('o.serviceAt = :serviceAt', { serviceAt: order.serviceAt })
                    .andWhere('o.status IN (:...statuses)', {
                    statuses: [constants_1.OrderStatus.ACCEPTED, constants_1.OrderStatus.CHECKED_IN, constants_1.OrderStatus.IN_SERVICE],
                })
                    .getOne();
                if (conflict)
                    throw new biz_exception_1.BizException('该时段已有订单，存在档期冲突', biz_exception_1.BizCode.ORDER_CONFLICT);
            }
            const ongoing = await manager
                .createQueryBuilder(order_entity_1.Order, 'o')
                .where('o.workerId = :workerId', { workerId })
                .andWhere('o.status IN (:...statuses)', {
                statuses: [constants_1.OrderStatus.ACCEPTED, constants_1.OrderStatus.CHECKED_IN, constants_1.OrderStatus.IN_SERVICE],
            })
                .getCount();
            if (ongoing >= maxConcurrent) {
                throw new biz_exception_1.BizException(`进行中订单已达上限 ${maxConcurrent} 单，请先完成已有订单`, biz_exception_1.BizCode.GRAB_FAILED);
            }
            order.workerId = workerId;
            order.status = constants_1.OrderStatus.ACCEPTED;
            await manager.save(order);
            return this.serialize(order);
        });
    }
    async checkIn(orderId, workerId, lat, lng) {
        const order = await this.orders.findOne({ where: { id: orderId } });
        if (!order)
            throw new biz_exception_1.BizException('订单不存在', biz_exception_1.BizCode.NOT_FOUND);
        if (order.workerId !== workerId)
            throw new biz_exception_1.BizException('不是你的订单', biz_exception_1.BizCode.FORBIDDEN);
        if (order.status !== constants_1.OrderStatus.ACCEPTED) {
            throw new biz_exception_1.BizException('当前状态不能签到', biz_exception_1.BizCode.ORDER_STATE);
        }
        if (order.latitude === null || order.longitude === null) {
            throw new biz_exception_1.BizException('订单缺少服务地址坐标', biz_exception_1.BizCode.OUT_OF_RANGE);
        }
        const fence = await this.lbs.checkFence({ lat, lng }, { lat: order.latitude, lng: order.longitude });
        order.status = constants_1.OrderStatus.CHECKED_IN;
        order.checkedInAt = new Date();
        await this.orders.save(order);
        return { ...fence, status: order.status };
    }
    async startService(orderId, workerId) {
        const order = await this.orders.findOne({ where: { id: orderId } });
        if (!order || order.workerId !== workerId)
            throw new biz_exception_1.BizException('订单不存在', biz_exception_1.BizCode.FORBIDDEN);
        order.status = constants_1.OrderStatus.IN_SERVICE;
        await this.orders.save(order);
        return this.serialize(order);
    }
    async complete(orderId, customerId) {
        const order = await this.orders.findOne({ where: { id: orderId } });
        if (!order || order.customerId !== customerId)
            throw new biz_exception_1.BizException('订单不存在', biz_exception_1.BizCode.FORBIDDEN);
        if (![constants_1.OrderStatus.CHECKED_IN, constants_1.OrderStatus.IN_SERVICE, constants_1.OrderStatus.PENDING_ACCEPTANCE].includes(order.status)) {
            throw new biz_exception_1.BizException('当前状态不能验收', biz_exception_1.BizCode.ORDER_STATE);
        }
        order.status = constants_1.OrderStatus.COMPLETED;
        order.completedAt = new Date();
        order.paymentStatus = constants_1.PaymentStatus.SETTLED;
        await this.orders.save(order);
        return this.serialize(order);
    }
    async listCustomer(customerId) {
        return this.orders.find({ where: { customerId }, order: { createdAt: 'DESC' }, take: 50 });
    }
    async listWorker(workerId) {
        return this.orders.find({ where: { workerId }, order: { createdAt: 'DESC' }, take: 50 });
    }
    async detail(id) {
        const order = await this.orders.findOne({ where: { id } });
        if (!order)
            throw new biz_exception_1.BizException('订单不存在', biz_exception_1.BizCode.NOT_FOUND);
        return this.serialize(order);
    }
    serialize(o) {
        return {
            id: o.id,
            orderNo: o.orderNo,
            type: o.type,
            serviceType: o.serviceType,
            description: o.description,
            amount: Number(o.amount),
            status: o.status,
            paymentStatus: o.paymentStatus,
            serviceAt: o.serviceAt,
            address: o.address,
            workerId: o.workerId,
            grid: o.latitude && o.longitude ? (0, geo_1.geoHash)(o.latitude, o.longitude) : null,
            createdAt: o.createdAt,
        };
    }
};
exports.OrdersService = OrdersService;
exports.OrdersService = OrdersService = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, typeorm_1.InjectRepository)(order_entity_1.Order)),
    __metadata("design:paramtypes", [typeorm_2.Repository,
        lbs_service_1.LbsService,
        users_service_1.UsersService,
        workers_service_1.WorkersService])
], OrdersService);
//# sourceMappingURL=orders.service.js.map