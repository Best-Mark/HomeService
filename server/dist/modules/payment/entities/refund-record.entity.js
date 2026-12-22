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
exports.RefundRecord = void 0;
const typeorm_1 = require("typeorm");
let RefundRecord = class RefundRecord {
    id;
    idempotencyKey;
    orderNo;
    amount;
    reason;
    status;
    detail;
    createdAt;
};
exports.RefundRecord = RefundRecord;
__decorate([
    (0, typeorm_1.PrimaryGeneratedColumn)(),
    __metadata("design:type", Number)
], RefundRecord.prototype, "id", void 0);
__decorate([
    (0, typeorm_1.Index)({ unique: true }),
    (0, typeorm_1.Column)({ length: 64, comment: '幂等键：orderNo + reason' }),
    __metadata("design:type", String)
], RefundRecord.prototype, "idempotencyKey", void 0);
__decorate([
    (0, typeorm_1.Index)(),
    (0, typeorm_1.Column)({ length: 64, comment: '订单号' }),
    __metadata("design:type", String)
], RefundRecord.prototype, "orderNo", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'decimal', precision: 12, scale: 2 }),
    __metadata("design:type", String)
], RefundRecord.prototype, "amount", void 0);
__decorate([
    (0, typeorm_1.Column)({ length: 64 }),
    __metadata("design:type", String)
], RefundRecord.prototype, "reason", void 0);
__decorate([
    (0, typeorm_1.Column)({ length: 32, default: 'PENDING_GATEWAY', comment: 'PENDING_GATEWAY / REFUNDED / FAILED' }),
    __metadata("design:type", String)
], RefundRecord.prototype, "status", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'text', nullable: true, comment: '网关返回或失败原因' }),
    __metadata("design:type", String)
], RefundRecord.prototype, "detail", void 0);
__decorate([
    (0, typeorm_1.CreateDateColumn)(),
    __metadata("design:type", Date)
], RefundRecord.prototype, "createdAt", void 0);
exports.RefundRecord = RefundRecord = __decorate([
    (0, typeorm_1.Entity)('refund_records')
], RefundRecord);
//# sourceMappingURL=refund-record.entity.js.map