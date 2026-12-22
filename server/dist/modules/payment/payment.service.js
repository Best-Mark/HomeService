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
var PaymentService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.PaymentService = void 0;
const common_1 = require("@nestjs/common");
const config_1 = require("@nestjs/config");
const typeorm_1 = require("@nestjs/typeorm");
const typeorm_2 = require("typeorm");
const biz_exception_1 = require("../../common/responses/biz.exception");
const refund_record_entity_1 = require("./entities/refund-record.entity");
let PaymentService = PaymentService_1 = class PaymentService {
    config;
    refunds;
    logger = new common_1.Logger(PaymentService_1.name);
    constructor(config, refunds) {
        this.config = config;
        this.refunds = refunds;
    }
    async createPayment(orderId, amount, channel) {
        const mchId = this.config.get('pay.mchId');
        if (!mchId && channel !== 'corporate') {
            throw new biz_exception_1.BizException('服务端尚未配置微信支付商户号（WX_MCH_ID）', biz_exception_1.BizCode.FORBIDDEN);
        }
        this.logger.warn(`支付下单待接入真实网关：order=${orderId} amount=${amount} channel=${channel}`);
        return {
            orderId,
            channel,
            amount,
            status: 'PENDING_GATEWAY',
            payParams: null,
            note: '支付网关为脚手架占位，接入商户号后放开',
        };
    }
    async handleNotify(payload) {
        this.logger.warn(`收到支付回调（占位未验签）: ${JSON.stringify(payload).slice(0, 200)}`);
        return { handled: true };
    }
    async refund(orderNo, amount, reason) {
        if (!orderNo || !Number.isFinite(amount) || amount <= 0) {
            throw new biz_exception_1.BizException('退款参数不正确', biz_exception_1.BizCode.SETTLE_FAILED);
        }
        const key = `${orderNo}:${reason}`;
        const existing = await this.refunds.findOne({ where: { idempotencyKey: key } });
        if (existing) {
            return {
                idempotencyKey: key,
                status: existing.status,
                repeated: true,
                message: existing.status === 'REFUNDED' ? '该笔已退款' : '该笔退款已登记，等待网关处理',
            };
        }
        const mchId = this.config.get('pay.mchId');
        const record = this.refunds.create({
            idempotencyKey: key,
            orderNo,
            amount: amount.toFixed(2),
            reason,
            status: 'PENDING_GATEWAY',
            detail: mchId ? '待调用微信退款接口' : '未配置支付商户号，待接入网关后补发',
        });
        await this.refunds.save(record);
        this.logger.warn(`退款待接入真实网关：orderNo=${orderNo} amount=${amount} reason=${reason}`);
        return {
            idempotencyKey: key,
            status: record.status,
            repeated: false,
            message: '退款已登记，资金将原路退回',
        };
    }
    async withdraw(workerId, amount, target) {
        if (amount <= 0)
            throw new biz_exception_1.BizException('提现金额必须大于 0', biz_exception_1.BizCode.SETTLE_FAILED);
        this.logger.warn(`提现待接入真实网关：worker=${workerId} amount=${amount} target=${target}`);
        return { workerId, amount, target, status: 'PENDING_GATEWAY' };
    }
};
exports.PaymentService = PaymentService;
exports.PaymentService = PaymentService = PaymentService_1 = __decorate([
    (0, common_1.Injectable)(),
    __param(1, (0, typeorm_1.InjectRepository)(refund_record_entity_1.RefundRecord)),
    __metadata("design:paramtypes", [config_1.ConfigService,
        typeorm_2.Repository])
], PaymentService);
//# sourceMappingURL=payment.service.js.map