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
exports.WithdrawalAccount = void 0;
const typeorm_1 = require("typeorm");
let WithdrawalAccount = class WithdrawalAccount {
    id;
    workerId;
    type;
    accountEncrypted;
    accountName;
    bankName;
    updatedAt;
};
exports.WithdrawalAccount = WithdrawalAccount;
__decorate([
    (0, typeorm_1.PrimaryGeneratedColumn)(),
    __metadata("design:type", Number)
], WithdrawalAccount.prototype, "id", void 0);
__decorate([
    (0, typeorm_1.Column)({ comment: '关联 workers.id' }),
    __metadata("design:type", Number)
], WithdrawalAccount.prototype, "workerId", void 0);
__decorate([
    (0, typeorm_1.Column)({ length: 16 }),
    __metadata("design:type", String)
], WithdrawalAccount.prototype, "type", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'text', comment: 'AES-256-GCM 加密后的账号' }),
    __metadata("design:type", String)
], WithdrawalAccount.prototype, "accountEncrypted", void 0);
__decorate([
    (0, typeorm_1.Column)({ length: 64 }),
    __metadata("design:type", String)
], WithdrawalAccount.prototype, "accountName", void 0);
__decorate([
    (0, typeorm_1.Column)({ length: 64, nullable: true }),
    __metadata("design:type", String)
], WithdrawalAccount.prototype, "bankName", void 0);
__decorate([
    (0, typeorm_1.UpdateDateColumn)(),
    __metadata("design:type", Date)
], WithdrawalAccount.prototype, "updatedAt", void 0);
exports.WithdrawalAccount = WithdrawalAccount = __decorate([
    (0, typeorm_1.Entity)('withdrawal_accounts'),
    (0, typeorm_1.Index)(['workerId', 'type'], { unique: true })
], WithdrawalAccount);
//# sourceMappingURL=withdrawal-account.entity.js.map