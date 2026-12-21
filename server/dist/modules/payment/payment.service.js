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
var PaymentService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.PaymentService = void 0;
const common_1 = require("@nestjs/common");
const config_1 = require("@nestjs/config");
const biz_exception_1 = require("../../common/responses/biz.exception");
let PaymentService = PaymentService_1 = class PaymentService {
    config;
    logger = new common_1.Logger(PaymentService_1.name);
    constructor(config) {
        this.config = config;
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
    __metadata("design:paramtypes", [config_1.ConfigService])
], PaymentService);
//# sourceMappingURL=payment.service.js.map