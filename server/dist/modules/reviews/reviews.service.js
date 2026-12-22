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
exports.ReviewsService = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const typeorm_2 = require("typeorm");
const constants_1 = require("../../common/constants");
const biz_exception_1 = require("../../common/responses/biz.exception");
const orders_service_1 = require("../orders/orders.service");
const workers_service_1 = require("../workers/workers.service");
const review_entity_1 = require("./entities/review.entity");
let ReviewsService = class ReviewsService {
    reviews;
    orders;
    workers;
    constructor(reviews, orders, workers) {
        this.reviews = reviews;
        this.orders = orders;
        this.workers = workers;
    }
    async rate(customerId, orderId, dto) {
        const order = await this.orders.findForReview(orderId);
        if (order.customerId !== customerId)
            throw new biz_exception_1.BizException('不是你的订单', biz_exception_1.BizCode.FORBIDDEN);
        if (![constants_1.OrderStatus.COMPLETED, constants_1.OrderStatus.RATED].includes(order.status)) {
            throw new biz_exception_1.BizException('服务完成并确认后才能评价', biz_exception_1.BizCode.ORDER_STATE);
        }
        const existing = await this.reviews.findOne({ where: { orderId } });
        if (existing)
            throw new biz_exception_1.BizException('该订单已评价', biz_exception_1.BizCode.FORBIDDEN);
        if (!order.workerId)
            throw new biz_exception_1.BizException('订单未绑定师傅，无法评价', biz_exception_1.BizCode.ORDER_STATE);
        const rating = Number(dto.rating);
        if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
            throw new biz_exception_1.BizException('评分必须是 1-5 的整数', biz_exception_1.BizCode.ORDER_STATE);
        }
        const row = this.reviews.create({
            orderId,
            workerId: order.workerId,
            customerId,
            rating,
            comment: dto.comment?.trim() || null,
        });
        try {
            await this.reviews.save(row);
        }
        catch (e) {
            if (/unique|duplicate/i.test(e.message)) {
                throw new biz_exception_1.BizException('该订单已评价', biz_exception_1.BizCode.FORBIDDEN);
            }
            throw e;
        }
        await this.recalc(order.workerId);
        await this.orders.markRated(orderId);
        return this.serialize(row);
    }
    async byWorker(workerId, limit = 20) {
        const rows = await this.reviews.find({
            where: { workerId },
            order: { createdAt: 'DESC' },
            take: Math.min(Math.max(Number(limit) || 20, 1), 50),
        });
        return rows.map((row) => this.serialize(row));
    }
    async stats(workerId) {
        const rows = await this.reviews.find({ where: { workerId } });
        if (!rows.length)
            return { rating: 5, reviewCount: 0 };
        const sum = rows.reduce((acc, row) => acc + Number(row.rating), 0);
        return { rating: Math.round((sum / rows.length) * 100) / 100, reviewCount: rows.length };
    }
    async recalc(workerId) {
        const stats = await this.stats(workerId);
        await this.workers.setReviewStats(workerId, stats.rating, stats.reviewCount);
    }
    serialize(row) {
        return {
            id: row.id,
            orderId: row.orderId,
            rating: row.rating,
            comment: row.comment,
            createdAt: row.createdAt,
        };
    }
};
exports.ReviewsService = ReviewsService;
exports.ReviewsService = ReviewsService = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, typeorm_1.InjectRepository)(review_entity_1.Review)),
    __metadata("design:paramtypes", [typeorm_2.Repository,
        orders_service_1.OrdersService,
        workers_service_1.WorkersService])
], ReviewsService);
//# sourceMappingURL=reviews.service.js.map