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
const payment_service_1 = require("../payment/payment.service");
const users_service_1 = require("../users/users.service");
const workers_service_1 = require("../workers/workers.service");
const order_entity_1 = require("./entities/order.entity");
let OrdersService = class OrdersService {
    orders;
    lbs;
    users;
    workers;
    payments;
    constructor(orders, lbs, users, workers, payments) {
        this.orders = orders;
        this.lbs = lbs;
        this.users = users;
        this.workers = workers;
        this.payments = payments;
    }
    async configHours(key, fallback) {
        const raw = Number((await this.users.getConfig(key, String(fallback))) ?? fallback);
        return Number.isFinite(raw) && raw > 0 ? raw : fallback;
    }
    async resolveExpiry(validHours) {
        const configured = Number((await this.users.getConfig('lead_ttl_hours', '72')) ?? 72);
        const fallback = Number.isFinite(configured) && configured > 0 ? configured : 72;
        const chosen = Number(validHours ?? fallback);
        const hours = Number.isFinite(chosen) && chosen > 0 ? Math.min(Math.max(Math.floor(chosen), 1), 720) : fallback;
        return new Date(Date.now() + hours * 60 * 60 * 1000);
    }
    async createRetail(customerId, dto) {
        const serviceType = await this.users.assertServiceType(dto.serviceType);
        const order = this.orders.create({
            orderNo: (0, id_1.bizNo)('HS'),
            type: constants_1.OrderType.RETAIL,
            customerId,
            serviceType,
            description: dto.description ?? null,
            amount: dto.amount.toFixed(2),
            status: constants_1.OrderStatus.PENDING_PAYMENT,
            paymentStatus: constants_1.PaymentStatus.PENDING,
            serviceAt: dto.serviceAt ?? null,
            durationHours: dto.durationHours ?? null,
            address: dto.address ?? null,
            latitude: dto.latitude ?? null,
            longitude: dto.longitude ?? null,
            matchRadius: dto.matchRadius ?? 5000,
            expiresAt: await this.resolveExpiry(dto.validHours),
            attachments: dto.attachments ?? null,
        });
        await this.orders.save(order);
        return this.serialize(order);
    }
    async publishLead(customerId, dto) {
        const serviceType = await this.users.assertServiceType(dto.serviceType);
        const preferred = dto.preferredWorkerId ? await this.workers.findById(dto.preferredWorkerId) : null;
        if (preferred && !(preferred.skills ?? []).includes(serviceType)) {
            throw new biz_exception_1.BizException('该师傅未开通此服务工种，请改选其他师傅', biz_exception_1.BizCode.FORBIDDEN);
        }
        const now = Date.now();
        const confirmHours = await this.configHours('direct_confirm_hours', 2);
        const order = this.orders.create({
            orderNo: (0, id_1.bizNo)('LD'),
            type: constants_1.OrderType.RETAIL,
            customerId,
            serviceType,
            description: dto.description ?? null,
            amount: dto.amount.toFixed(2),
            status: constants_1.OrderStatus.MATCHING,
            paymentStatus: constants_1.PaymentStatus.PENDING,
            serviceAt: dto.serviceAt ?? null,
            durationHours: dto.durationHours ?? null,
            address: dto.address ?? null,
            latitude: dto.latitude ?? null,
            longitude: dto.longitude ?? null,
            matchRadius: dto.matchRadius ?? 5000,
            expiresAt: await this.resolveExpiry(dto.validHours),
            attachments: dto.attachments ?? null,
            assignMode: preferred ? constants_1.AssignMode.DIRECT : constants_1.AssignMode.GRAB,
            preferredWorkerId: preferred?.id ?? null,
            directState: preferred ? constants_1.DirectState.PENDING_CONFIRM : constants_1.DirectState.NONE,
            directConfirmDeadline: preferred ? new Date(now + confirmHours * 60 * 60 * 1000) : null,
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
            .andWhere('o.workerId IS NULL')
            .andWhere('(o.assignMode IS NULL OR o.assignMode = :grab)', { grab: constants_1.AssignMode.GRAB })
            .andWhere('o.expiresAt > :now', { now: new Date() });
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
        const radius = Number(order.matchRadius ?? configured ?? 5000);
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
    async directInbox(workerId) {
        return this.orders.find({
            where: {
                preferredWorkerId: workerId,
                directState: constants_1.DirectState.PENDING_CONFIRM,
            },
            order: { createdAt: 'DESC' },
            take: 50,
        });
    }
    async directDecision(orderId, workerId, action) {
        const maxConcurrent = Number((await this.users.getConfig('max_concurrent_orders', '5')) ?? 5);
        return this.orders.manager.transaction(async (manager) => {
            const order = await manager.findOne(order_entity_1.Order, { where: { id: orderId } });
            if (!order)
                throw new biz_exception_1.BizException('订单不存在', biz_exception_1.BizCode.NOT_FOUND);
            if (order.preferredWorkerId !== workerId)
                throw new biz_exception_1.BizException('不是指定给你的订单', biz_exception_1.BizCode.FORBIDDEN);
            if (order.directState !== constants_1.DirectState.PENDING_CONFIRM) {
                throw new biz_exception_1.BizException('该指定单已处理，请勿重复操作', biz_exception_1.BizCode.ORDER_STATE);
            }
            if (order.expiresAt && new Date(order.expiresAt).getTime() <= Date.now()) {
                throw new biz_exception_1.BizException('需求已过期，无法处理', biz_exception_1.BizCode.ORDER_STATE);
            }
            if (action === 'reject') {
                const hours = await this.configHours('direct_decision_hours', 2);
                order.directState = constants_1.DirectState.AWAITING_DECISION;
                order.decisionDeadline = new Date(Date.now() + hours * 60 * 60 * 1000);
                order.directConfirmDeadline = null;
                await manager.save(order);
                return this.serialize(order);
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
            order.acceptedAt = new Date();
            order.directState = constants_1.DirectState.CONFIRMED;
            order.directConfirmDeadline = null;
            order.decisionDeadline = null;
            await manager.save(order);
            return this.serialize(order);
        });
    }
    async decide(customerId, orderId, action) {
        return this.orders.manager.transaction(async (manager) => {
            const order = await manager.findOne(order_entity_1.Order, { where: { id: orderId } });
            if (!order)
                throw new biz_exception_1.BizException('订单不存在', biz_exception_1.BizCode.NOT_FOUND);
            if (order.customerId !== customerId)
                throw new biz_exception_1.BizException('不是你的订单', biz_exception_1.BizCode.FORBIDDEN);
            if (order.directState !== constants_1.DirectState.AWAITING_DECISION) {
                throw new biz_exception_1.BizException('当前订单无需决策', biz_exception_1.BizCode.ORDER_STATE);
            }
            if (action === 'rematch') {
                order.assignMode = constants_1.AssignMode.GRAB;
                order.preferredWorkerId = null;
                order.directState = constants_1.DirectState.NONE;
                order.decisionDeadline = null;
                order.directConfirmDeadline = null;
                order.status = constants_1.OrderStatus.MATCHING;
                order.expiresAt = await this.resolveExpiry();
                await manager.save(order);
                return { action: 'rematch', order: this.serialize(order) };
            }
            const fresh = this.orders.create({
                orderNo: (0, id_1.bizNo)('LD'),
                type: order.type,
                customerId: order.customerId,
                serviceType: order.serviceType,
                description: order.description,
                amount: order.amount,
                status: constants_1.OrderStatus.MATCHING,
                paymentStatus: order.paymentStatus,
                serviceAt: order.serviceAt,
                durationHours: order.durationHours,
                address: order.address,
                latitude: order.latitude,
                longitude: order.longitude,
                matchRadius: order.matchRadius,
                expiresAt: await this.resolveExpiry(),
                attachments: order.attachments,
                assignMode: constants_1.AssignMode.GRAB,
                preferredWorkerId: null,
                directState: constants_1.DirectState.NONE,
            });
            await manager.save(fresh);
            order.status = constants_1.OrderStatus.CANCELLED;
            order.directState = constants_1.DirectState.NONE;
            order.decisionDeadline = null;
            await manager.save(order);
            if (order.paymentStatus === constants_1.PaymentStatus.ESCROWED) {
                await this.payments.refund(order.orderNo, Number(order.amount), 'redecision_republish');
                order.paymentStatus = constants_1.PaymentStatus.REFUNDED;
                await manager.save(order);
            }
            return { action: 'republish', order: this.serialize(fresh), fromOrderNo: order.orderNo };
        });
    }
    async expireDirectOrders() {
        const results = [];
        const now = new Date();
        const pending = await this.orders.find({
            where: { directState: constants_1.DirectState.PENDING_CONFIRM, directConfirmDeadline: (0, typeorm_2.LessThan)(now) },
            take: 200,
        });
        const decisionHours = await this.configHours('direct_decision_hours', 2);
        for (const order of pending) {
            try {
                if (!order.directConfirmDeadline || new Date(order.directConfirmDeadline).getTime() > Date.now())
                    continue;
                order.directState = constants_1.DirectState.AWAITING_DECISION;
                order.decisionDeadline = new Date(Date.now() + decisionHours * 60 * 60 * 1000);
                order.directConfirmDeadline = null;
                await this.orders.save(order);
                results.push({ orderId: order.id, action: 'confirm_timeout_to_decision', ok: true });
            }
            catch (e) {
                results.push({ orderId: order.id, action: 'confirm_timeout_to_decision', ok: false, message: e.message });
            }
        }
        const awaiting = await this.orders.find({
            where: { directState: constants_1.DirectState.AWAITING_DECISION, decisionDeadline: (0, typeorm_2.LessThan)(now) },
            take: 200,
        });
        for (const order of awaiting) {
            try {
                if (!order.decisionDeadline || new Date(order.decisionDeadline).getTime() > Date.now())
                    continue;
                order.status = constants_1.OrderStatus.CANCELLED;
                order.directState = constants_1.DirectState.NONE;
                order.decisionDeadline = null;
                if (order.paymentStatus === constants_1.PaymentStatus.ESCROWED) {
                    await this.payments.refund(order.orderNo, Number(order.amount), 'direct_decision_timeout');
                    order.paymentStatus = constants_1.PaymentStatus.REFUNDED;
                }
                await this.orders.save(order);
                results.push({ orderId: order.id, action: 'decision_timeout_refund', ok: true });
            }
            catch (e) {
                results.push({ orderId: order.id, action: 'decision_timeout_refund', ok: false, message: e.message });
            }
        }
        return results;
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
            if (order.expiresAt && new Date(order.expiresAt).getTime() <= Date.now()) {
                throw new biz_exception_1.BizException('需求已过期下架，无法抢单', biz_exception_1.BizCode.ORDER_STATE);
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
            order.acceptedAt = new Date();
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
        if (order.status !== constants_1.OrderStatus.CHECKED_IN) {
            throw new biz_exception_1.BizException('请先上门签到再开始服务', biz_exception_1.BizCode.ORDER_STATE);
        }
        order.status = constants_1.OrderStatus.IN_SERVICE;
        order.startedAt = new Date();
        await this.orders.save(order);
        return this.serialize(order);
    }
    async finishByWorker(orderId, workerId) {
        const order = await this.orders.findOne({ where: { id: orderId } });
        if (!order || order.workerId !== workerId)
            throw new biz_exception_1.BizException('订单不存在', biz_exception_1.BizCode.FORBIDDEN);
        if (![constants_1.OrderStatus.CHECKED_IN, constants_1.OrderStatus.IN_SERVICE].includes(order.status)) {
            throw new biz_exception_1.BizException('当前状态不能完成服务', biz_exception_1.BizCode.ORDER_STATE);
        }
        order.status = constants_1.OrderStatus.PENDING_ACCEPTANCE;
        order.completedAt = new Date();
        order.paymentStatus = constants_1.PaymentStatus.ESCROWED;
        await this.orders.save(order);
        return this.serialize(order);
    }
    async complete(orderId, customerId) {
        const order = await this.orders.findOne({ where: { id: orderId } });
        if (!order || order.customerId !== customerId)
            throw new biz_exception_1.BizException('订单不存在', biz_exception_1.BizCode.FORBIDDEN);
        return this.confirmAcceptance(order, 'customer');
    }
    async expireLeads() {
        const now = new Date();
        const rows = await this.orders.find({
            where: {
                status: (0, typeorm_2.In)([constants_1.OrderStatus.PENDING_PAYMENT, constants_1.OrderStatus.PAID, constants_1.OrderStatus.MATCHING]),
                workerId: (0, typeorm_2.IsNull)(),
                expiresAt: (0, typeorm_2.LessThan)(now),
            },
            take: 200,
        });
        const result = [];
        for (const order of rows) {
            try {
                if (order.expiresAt && new Date(order.expiresAt).getTime() > now.getTime())
                    continue;
                const wasPaid = order.status === constants_1.OrderStatus.PAID || order.paymentStatus === constants_1.PaymentStatus.ESCROWED;
                order.status = constants_1.OrderStatus.EXPIRED;
                await this.orders.save(order);
                result.push({ orderId: order.id, orderNo: order.orderNo, wasPaid, ok: true });
            }
            catch (e) {
                result.push({
                    orderId: order.id,
                    orderNo: order.orderNo,
                    wasPaid: false,
                    ok: false,
                    message: e.message,
                });
            }
        }
        return result;
    }
    async autoConfirmAcceptance(hours) {
        const cutoff = new Date(Date.now() - Math.max(1, hours) * 60 * 60 * 1000);
        const rows = await this.orders.find({
            where: { status: constants_1.OrderStatus.PENDING_ACCEPTANCE, completedAt: (0, typeorm_2.LessThan)(cutoff) },
            take: 100,
        });
        const result = [];
        for (const order of rows) {
            try {
                await this.confirmAcceptance(order, 'timeout');
                result.push({ orderId: order.id, ok: true });
            }
            catch (e) {
                result.push({ orderId: order.id, ok: false, message: e.message });
            }
        }
        return result;
    }
    async confirmAcceptance(order, source) {
        if (order.status !== constants_1.OrderStatus.PENDING_ACCEPTANCE) {
            throw new biz_exception_1.BizException(source === 'timeout' ? '订单不在待验收状态' : '当前状态不能验收', biz_exception_1.BizCode.ORDER_STATE);
        }
        order.status = constants_1.OrderStatus.COMPLETED;
        order.paymentStatus = constants_1.PaymentStatus.SETTLED;
        order.confirmedAt = new Date();
        await this.orders.save(order);
        if (order.workerId)
            await this.workers.markCompleted(order.workerId);
        return this.serialize(order);
    }
    async markRated(orderId) {
        const order = await this.orders.findOne({ where: { id: orderId } });
        if (!order)
            throw new biz_exception_1.BizException('订单不存在', biz_exception_1.BizCode.NOT_FOUND);
        if (order.status === constants_1.OrderStatus.RATED)
            return this.serialize(order);
        if (order.status !== constants_1.OrderStatus.COMPLETED) {
            throw new biz_exception_1.BizException('当前状态不能评价', biz_exception_1.BizCode.ORDER_STATE);
        }
        order.status = constants_1.OrderStatus.RATED;
        await this.orders.save(order);
        return this.serialize(order);
    }
    async findForReview(orderId) {
        const order = await this.orders.findOne({ where: { id: orderId } });
        if (!order)
            throw new biz_exception_1.BizException('订单不存在', biz_exception_1.BizCode.NOT_FOUND);
        return {
            id: order.id,
            customerId: order.customerId,
            workerId: order.workerId,
            status: order.status,
        };
    }
    async listCompletedForSettlement() {
        return this.orders.find({
            where: { status: (0, typeorm_2.In)([constants_1.OrderStatus.COMPLETED, constants_1.OrderStatus.RATED]) },
            order: { completedAt: 'DESC' },
            take: 200,
        });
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
            acceptedAt: o.acceptedAt,
            checkedInAt: o.checkedInAt,
            startedAt: o.startedAt,
            completedAt: o.completedAt,
            confirmedAt: o.confirmedAt,
            expiresAt: o.expiresAt,
            address: o.address,
            matchRadius: o.matchRadius,
            workerId: o.workerId,
            assignMode: o.assignMode ?? 0,
            preferredWorkerId: o.preferredWorkerId ?? null,
            directState: o.directState ?? 0,
            decisionDeadline: o.decisionDeadline ?? null,
            directConfirmDeadline: o.directConfirmDeadline ?? null,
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
        workers_service_1.WorkersService,
        payment_service_1.PaymentService])
], OrdersService);
//# sourceMappingURL=orders.service.js.map