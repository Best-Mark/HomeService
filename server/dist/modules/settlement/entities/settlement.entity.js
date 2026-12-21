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
exports.Settlement = void 0;
const typeorm_1 = require("typeorm");
const constants_1 = require("../../../common/constants");
let Settlement = class Settlement {
    id;
    settlementNo;
    orderId;
    workerId;
    amount;
    commissionRate;
    commissionAmount;
    workMinutes;
    status;
    retentionBatch;
    paidAt;
    createdAt;
    updatedAt;
};
exports.Settlement = Settlement;
__decorate([
    (0, typeorm_1.PrimaryGeneratedColumn)(),
    __metadata("design:type", Number)
], Settlement.prototype, "id", void 0);
__decorate([
    (0, typeorm_1.Index)({ unique: true }),
    (0, typeorm_1.Column)({ length: 32 }),
    __metadata("design:type", String)
], Settlement.prototype, "settlementNo", void 0);
__decorate([
    (0, typeorm_1.Index)(),
    (0, typeorm_1.Column)({ comment: '关联 orders.id' }),
    __metadata("design:type", Number)
], Settlement.prototype, "orderId", void 0);
__decorate([
    (0, typeorm_1.Column)({ comment: '收款方 workers.id' }),
    __metadata("design:type", Number)
], Settlement.prototype, "workerId", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'decimal', precision: 12, scale: 2 }),
    __metadata("design:type", String)
], Settlement.prototype, "amount", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'decimal', precision: 5, scale: 2, default: 0, comment: '平台佣金比例 %' }),
    __metadata("design:type", String)
], Settlement.prototype, "commissionRate", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'decimal', precision: 12, scale: 2, default: 0 }),
    __metadata("design:type", String)
], Settlement.prototype, "commissionAmount", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'int', nullable: true, comment: '商单队员出勤工时（分钟）' }),
    __metadata("design:type", Number)
], Settlement.prototype, "workMinutes", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'tinyint', default: constants_1.SettlementStatus.PENDING }),
    __metadata("design:type", Number)
], Settlement.prototype, "status", void 0);
__decorate([
    (0, typeorm_1.Column)({ length: 128, nullable: true, comment: '质保金冻结批次号（商单）' }),
    __metadata("design:type", String)
], Settlement.prototype, "retentionBatch", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'datetime', nullable: true }),
    __metadata("design:type", Date)
], Settlement.prototype, "paidAt", void 0);
__decorate([
    (0, typeorm_1.CreateDateColumn)(),
    __metadata("design:type", Date)
], Settlement.prototype, "createdAt", void 0);
__decorate([
    (0, typeorm_1.UpdateDateColumn)(),
    __metadata("design:type", Date)
], Settlement.prototype, "updatedAt", void 0);
exports.Settlement = Settlement = __decorate([
    (0, typeorm_1.Entity)('settlements')
], Settlement);
//# sourceMappingURL=settlement.entity.js.map