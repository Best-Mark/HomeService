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
exports.WorkerService = void 0;
const typeorm_1 = require("typeorm");
const constants_1 = require("../../../common/constants");
let WorkerService = class WorkerService {
    id;
    workerId;
    title;
    serviceType;
    description;
    price;
    durationHours;
    coverUrl;
    promoCode;
    status;
    viewCount;
    orderCount;
    createdAt;
    updatedAt;
};
exports.WorkerService = WorkerService;
__decorate([
    (0, typeorm_1.PrimaryGeneratedColumn)(),
    __metadata("design:type", Number)
], WorkerService.prototype, "id", void 0);
__decorate([
    (0, typeorm_1.Index)(),
    (0, typeorm_1.Column)({ comment: '关联 workers.id' }),
    __metadata("design:type", Number)
], WorkerService.prototype, "workerId", void 0);
__decorate([
    (0, typeorm_1.Column)({ length: 60 }),
    __metadata("design:type", String)
], WorkerService.prototype, "title", void 0);
__decorate([
    (0, typeorm_1.Column)({ length: 40 }),
    __metadata("design:type", String)
], WorkerService.prototype, "serviceType", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'text', nullable: true }),
    __metadata("design:type", String)
], WorkerService.prototype, "description", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'decimal', precision: 10, scale: 2 }),
    __metadata("design:type", String)
], WorkerService.prototype, "price", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'int', default: 1, comment: '预计服务时长（小时）' }),
    __metadata("design:type", Number)
], WorkerService.prototype, "durationHours", void 0);
__decorate([
    (0, typeorm_1.Column)({ length: 300, nullable: true }),
    __metadata("design:type", String)
], WorkerService.prototype, "coverUrl", void 0);
__decorate([
    (0, typeorm_1.Index)({ unique: true }),
    (0, typeorm_1.Column)({ length: 16, comment: '推广码（分享链接唯一标识）' }),
    __metadata("design:type", String)
], WorkerService.prototype, "promoCode", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'tinyint', default: constants_1.WorkerServiceStatus.ONLINE }),
    __metadata("design:type", Number)
], WorkerService.prototype, "status", void 0);
__decorate([
    (0, typeorm_1.Column)({ default: 0 }),
    __metadata("design:type", Number)
], WorkerService.prototype, "viewCount", void 0);
__decorate([
    (0, typeorm_1.Column)({ default: 0 }),
    __metadata("design:type", Number)
], WorkerService.prototype, "orderCount", void 0);
__decorate([
    (0, typeorm_1.CreateDateColumn)(),
    __metadata("design:type", Date)
], WorkerService.prototype, "createdAt", void 0);
__decorate([
    (0, typeorm_1.UpdateDateColumn)(),
    __metadata("design:type", Date)
], WorkerService.prototype, "updatedAt", void 0);
exports.WorkerService = WorkerService = __decorate([
    (0, typeorm_1.Entity)('worker_services')
], WorkerService);
//# sourceMappingURL=worker-service.entity.js.map