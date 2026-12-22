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
exports.Worker = void 0;
const typeorm_1 = require("typeorm");
const constants_1 = require("../../../common/constants");
let Worker = class Worker {
    id;
    userId;
    certificateCode;
    realName;
    idCardHash;
    idCardEncrypted;
    verifiedAt;
    idPhotoFront;
    idPhotoBack;
    skills;
    serviceGrids;
    rating;
    completedOrders;
    reviewCount;
    etaMinutes;
    status;
    latitude;
    longitude;
    locationUpdatedAt;
    createdAt;
    updatedAt;
};
exports.Worker = Worker;
__decorate([
    (0, typeorm_1.PrimaryGeneratedColumn)(),
    __metadata("design:type", Number)
], Worker.prototype, "id", void 0);
__decorate([
    (0, typeorm_1.Index)({ unique: true }),
    (0, typeorm_1.Column)({ comment: '关联 users.id' }),
    __metadata("design:type", Number)
], Worker.prototype, "userId", void 0);
__decorate([
    (0, typeorm_1.Index)({ unique: true }),
    (0, typeorm_1.Column)({ length: 32 }),
    __metadata("design:type", String)
], Worker.prototype, "certificateCode", void 0);
__decorate([
    (0, typeorm_1.Column)({ length: 64 }),
    __metadata("design:type", String)
], Worker.prototype, "realName", void 0);
__decorate([
    (0, typeorm_1.Index)({ unique: true }),
    (0, typeorm_1.Column)({ length: 64, nullable: true, comment: '身份证 HMAC，唯一性检索；明文不落库' }),
    __metadata("design:type", String)
], Worker.prototype, "idCardHash", void 0);
__decorate([
    (0, typeorm_1.Column)({ length: 256, nullable: true, select: false, comment: '身份证号 AES 加密存储' }),
    __metadata("design:type", String)
], Worker.prototype, "idCardEncrypted", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'datetime', nullable: true, comment: '实名认证通过时间' }),
    __metadata("design:type", Date)
], Worker.prototype, "verifiedAt", void 0);
__decorate([
    (0, typeorm_1.Column)({ length: 128, nullable: true, comment: '身份证人像面私密照片 token（非公开 URL）' }),
    __metadata("design:type", String)
], Worker.prototype, "idPhotoFront", void 0);
__decorate([
    (0, typeorm_1.Column)({ length: 128, nullable: true, comment: '身份证国徽面私密照片 token（非公开 URL）' }),
    __metadata("design:type", String)
], Worker.prototype, "idPhotoBack", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'simple-json', nullable: true, comment: '技能标签：["日常保洁","除尘除螨"]' }),
    __metadata("design:type", Array)
], Worker.prototype, "skills", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'simple-array', nullable: true, comment: '服务网格 geohash 前缀' }),
    __metadata("design:type", Array)
], Worker.prototype, "serviceGrids", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'decimal', precision: 4, scale: 2, default: 5 }),
    __metadata("design:type", String)
], Worker.prototype, "rating", void 0);
__decorate([
    (0, typeorm_1.Column)({ default: 0 }),
    __metadata("design:type", Number)
], Worker.prototype, "completedOrders", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'int', default: 0, comment: '客户评价数' }),
    __metadata("design:type", Number)
], Worker.prototype, "reviewCount", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'int', default: 20, comment: 'EDA 预计到达分钟数（缓存值）' }),
    __metadata("design:type", Number)
], Worker.prototype, "etaMinutes", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'tinyint', default: constants_1.WorkerStatus.PENDING }),
    __metadata("design:type", Number)
], Worker.prototype, "status", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'double', nullable: true }),
    __metadata("design:type", Number)
], Worker.prototype, "latitude", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'double', nullable: true }),
    __metadata("design:type", Number)
], Worker.prototype, "longitude", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'datetime', nullable: true }),
    __metadata("design:type", Date)
], Worker.prototype, "locationUpdatedAt", void 0);
__decorate([
    (0, typeorm_1.CreateDateColumn)(),
    __metadata("design:type", Date)
], Worker.prototype, "createdAt", void 0);
__decorate([
    (0, typeorm_1.UpdateDateColumn)(),
    __metadata("design:type", Date)
], Worker.prototype, "updatedAt", void 0);
exports.Worker = Worker = __decorate([
    (0, typeorm_1.Entity)('workers')
], Worker);
//# sourceMappingURL=worker.entity.js.map