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
exports.ReviewsController = void 0;
const common_1 = require("@nestjs/common");
const swagger_1 = require("@nestjs/swagger");
const public_decorator_1 = require("../../common/decorators/public.decorator");
const roles_guard_1 = require("../../common/guards/roles.guard");
const review_dto_1 = require("./dto/review.dto");
const reviews_service_1 = require("./reviews.service");
let ReviewsController = class ReviewsController {
    reviews;
    constructor(reviews) {
        this.reviews = reviews;
    }
    rate(req, orderId, dto) {
        return this.reviews.rate(req.user.id, Number(orderId), dto);
    }
    byWorker(workerId, limit) {
        return this.reviews.byWorker(Number(workerId), limit);
    }
};
exports.ReviewsController = ReviewsController;
__decorate([
    (0, common_1.Post)('orders/:orderId'),
    (0, swagger_1.ApiOperation)({ summary: '客户评价订单（一单一评）' }),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Param)('orderId')),
    __param(2, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Number, review_dto_1.CreateReviewDto]),
    __metadata("design:returntype", void 0)
], ReviewsController.prototype, "rate", null);
__decorate([
    (0, public_decorator_1.Public)(),
    (0, common_1.Get)('worker/:workerId'),
    (0, swagger_1.ApiOperation)({ summary: 'C 端浏览师傅评价' }),
    __param(0, (0, common_1.Param)('workerId')),
    __param(1, (0, common_1.Query)('limit')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Number, Number]),
    __metadata("design:returntype", void 0)
], ReviewsController.prototype, "byWorker", null);
exports.ReviewsController = ReviewsController = __decorate([
    (0, swagger_1.ApiTags)('客户评价'),
    (0, common_1.Controller)('reviews'),
    (0, common_1.UseGuards)(roles_guard_1.RolesGuard),
    __metadata("design:paramtypes", [reviews_service_1.ReviewsService])
], ReviewsController);
//# sourceMappingURL=reviews.controller.js.map