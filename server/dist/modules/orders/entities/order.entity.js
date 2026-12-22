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
exports.Order = void 0;
const typeorm_1 = require("typeorm");
const constants_1 = require("../../../common/constants");
let Order = class Order {
    id;
    orderNo;
    type;
    customerId;
    workerId;
    assignMode;
    preferredWorkerId;
    directState;
    decisionDeadline;
    directConfirmDeadline;
    teamId;
    serviceType;
    description;
    attachments;
    amount;
    status;
    paymentStatus;
    serviceAt;
    durationHours;
    address;
    latitude;
    longitude;
    matchRadius;
    acceptedAt;
    checkedInAt;
    startedAt;
    completedAt;
    confirmedAt;
    expiresAt;
    createdAt;
    updatedAt;
};
exports.Order = Order;
__decorate([
    (0, typeorm_1.PrimaryGeneratedColumn)(),
    __metadata("design:type", Number)
], Order.prototype, "id", void 0);
__decorate([
    (0, typeorm_1.Index)({ unique: true }),
    (0, typeorm_1.Column)({ length: 32 }),
    __metadata("design:type", String)
], Order.prototype, "orderNo", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'tinyint' }),
    __metadata("design:type", Number)
], Order.prototype, "type", void 0);
__decorate([
    (0, typeorm_1.Index)(),
    (0, typeorm_1.Column)({ comment: '下单用户 users.id（C端个人或B端企业账号）' }),
    __metadata("design:type", Number)
], Order.prototype, "customerId", void 0);
__decorate([
    (0, typeorm_1.Index)(),
    (0, typeorm_1.Column)({ nullable: true, comment: '接单师傅 workers.id' }),
    __metadata("design:type", Number)
], Order.prototype, "workerId", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'tinyint', default: 0, comment: '撮合方式：0=抢单，1=指定师傅' }),
    __metadata("design:type", Number)
], Order.prototype, "assignMode", void 0);
__decorate([
    (0, typeorm_1.Index)(),
    (0, typeorm_1.Column)({ nullable: true, comment: '指定师傅 workers.id（下单时预填，不进抢单大厅）' }),
    __metadata("design:type", Number)
], Order.prototype, "preferredWorkerId", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'tinyint', default: 0, comment: '指定单状态：0=无，1=待师傅确认，2=待用户决策，3=已确认' }),
    __metadata("design:type", Number)
], Order.prototype, "directState", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'datetime', nullable: true, comment: '指定单用户决策截止时间，超时自动取消退款' }),
    __metadata("design:type", Date)
], Order.prototype, "decisionDeadline", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'datetime', nullable: true, comment: '指定师傅确认截止时间，超时转用户决策' }),
    __metadata("design:type", Date)
], Order.prototype, "directConfirmDeadline", void 0);
__decorate([
    (0, typeorm_1.Column)({ nullable: true, comment: '商单团队 teams.id' }),
    __metadata("design:type", Number)
], Order.prototype, "teamId", void 0);
__decorate([
    (0, typeorm_1.Column)({ length: 64 }),
    __metadata("design:type", String)
], Order.prototype, "serviceType", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'text', nullable: true }),
    __metadata("design:type", String)
], Order.prototype, "description", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'simple-json', nullable: true, comment: '语音转文字/图片地址等附件' }),
    __metadata("design:type", Array)
], Order.prototype, "attachments", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'decimal', precision: 12, scale: 2 }),
    __metadata("design:type", String)
], Order.prototype, "amount", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'tinyint', default: constants_1.OrderStatus.PENDING_PAYMENT }),
    __metadata("design:type", Number)
], Order.prototype, "status", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'tinyint', default: constants_1.PaymentStatus.PENDING }),
    __metadata("design:type", Number)
], Order.prototype, "paymentStatus", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'datetime', nullable: true, comment: '预约上门时间（精确到 2 小时段）' }),
    __metadata("design:type", Date)
], Order.prototype, "serviceAt", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'int', nullable: true }),
    __metadata("design:type", Number)
], Order.prototype, "durationHours", void 0);
__decorate([
    (0, typeorm_1.Column)({ length: 512, nullable: true, comment: '服务地址（脱敏展示）' }),
    __metadata("design:type", String)
], Order.prototype, "address", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'double', nullable: true }),
    __metadata("design:type", Number)
], Order.prototype, "latitude", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'double', nullable: true }),
    __metadata("design:type", Number)
], Order.prototype, "longitude", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'int', default: 5000, comment: '智能匹配半径（米）' }),
    __metadata("design:type", Number)
], Order.prototype, "matchRadius", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'datetime', nullable: true, comment: '师傅接单时间' }),
    __metadata("design:type", Date)
], Order.prototype, "acceptedAt", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'datetime', nullable: true, comment: '师傅上门签到时间' }),
    __metadata("design:type", Date)
], Order.prototype, "checkedInAt", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'datetime', nullable: true, comment: '师傅开始服务时间' }),
    __metadata("design:type", Date)
], Order.prototype, "startedAt", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'datetime', nullable: true, comment: '师傅完工时间' }),
    __metadata("design:type", Date)
], Order.prototype, "completedAt", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'datetime', nullable: true, comment: '客户确认或超时自动完成时间' }),
    __metadata("design:type", Date)
], Order.prototype, "confirmedAt", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'datetime', nullable: true, comment: '需求有效期，到期未接单自动下架' }),
    __metadata("design:type", Date)
], Order.prototype, "expiresAt", void 0);
__decorate([
    (0, typeorm_1.CreateDateColumn)(),
    __metadata("design:type", Date)
], Order.prototype, "createdAt", void 0);
__decorate([
    (0, typeorm_1.UpdateDateColumn)(),
    __metadata("design:type", Date)
], Order.prototype, "updatedAt", void 0);
exports.Order = Order = __decorate([
    (0, typeorm_1.Entity)('orders')
], Order);
//# sourceMappingURL=order.entity.js.map