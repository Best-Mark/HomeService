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
exports.WithdrawalDecisionDto = exports.ApplyWithdrawalDto = exports.BindWithdrawalAccountDto = void 0;
const class_transformer_1 = require("class-transformer");
const class_validator_1 = require("class-validator");
const constants_1 = require("../../../common/constants");
class BindWithdrawalAccountDto {
    target;
    account;
    accountName;
    bankName;
}
exports.BindWithdrawalAccountDto = BindWithdrawalAccountDto;
__decorate([
    (0, class_validator_1.IsEnum)(constants_1.WithdrawalTarget),
    __metadata("design:type", String)
], BindWithdrawalAccountDto.prototype, "target", void 0);
__decorate([
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.Length)(4, 80),
    __metadata("design:type", String)
], BindWithdrawalAccountDto.prototype, "account", void 0);
__decorate([
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.Length)(1, 64),
    __metadata("design:type", String)
], BindWithdrawalAccountDto.prototype, "accountName", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.Length)(0, 64),
    __metadata("design:type", String)
], BindWithdrawalAccountDto.prototype, "bankName", void 0);
class ApplyWithdrawalDto {
    amount;
    target;
    remark;
}
exports.ApplyWithdrawalDto = ApplyWithdrawalDto;
__decorate([
    (0, class_transformer_1.Type)(() => Number),
    (0, class_validator_1.IsNumber)({ maxDecimalPlaces: 2 }),
    (0, class_validator_1.Min)(0.01),
    __metadata("design:type", Number)
], ApplyWithdrawalDto.prototype, "amount", void 0);
__decorate([
    (0, class_validator_1.IsEnum)(constants_1.WithdrawalTarget),
    __metadata("design:type", String)
], ApplyWithdrawalDto.prototype, "target", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.Length)(0, 100),
    __metadata("design:type", String)
], ApplyWithdrawalDto.prototype, "remark", void 0);
class WithdrawalDecisionDto {
    remark;
}
exports.WithdrawalDecisionDto = WithdrawalDecisionDto;
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.Length)(0, 200),
    __metadata("design:type", String)
], WithdrawalDecisionDto.prototype, "remark", void 0);
//# sourceMappingURL=withdrawal.dto.js.map