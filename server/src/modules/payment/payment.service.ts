import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { BizException, BizCode } from '../../common/responses/biz.exception';

/**
 * 支付网关占位层：微信支付（服务商分账）/ 对公打款。
 * 真实签名与回调验签在生产接入时补齐；这里先把接口契约与错误口径固定下来，
 * 避免业务模块直接耦合支付 SDK。
 */
@Injectable()
export class PaymentService {
  private readonly logger = new Logger(PaymentService.name);

  constructor(private readonly config: ConfigService) {}

  async createPayment(orderId: number, amount: number, channel: 'wechat' | 'alipay' | 'corporate') {
    const mchId = this.config.get<string>('pay.mchId');
    if (!mchId && channel !== 'corporate') {
      throw new BizException('服务端尚未配置微信支付商户号（WX_MCH_ID）', BizCode.FORBIDDEN);
    }
    // TODO(prod): 调用微信支付 V3 下单接口，返回 prepay_id / 小程序支付参数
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

  /** 支付回调：验签 + 幂等更新订单 + 触发后续流程。 */
  async handleNotify(payload: Record<string, unknown>) {
    // TODO(prod): 验签（微信支付 V3 平台证书）、幂等键、金额比对
    this.logger.warn(`收到支付回调（占位未验签）: ${JSON.stringify(payload).slice(0, 200)}`);
    return { handled: true };
  }

  /** 提现打款：打至银行卡/微信零钱，对公账期由国家结算模块驱动。 */
  async withdraw(workerId: number, amount: number, target: 'bank' | 'wechat' | 'alipay') {
    if (amount <= 0) throw new BizException('提现金额必须大于 0', BizCode.SETTLE_FAILED);
    // TODO(prod): 对接代发/付款到零钱接口 + 风控限额校验
    this.logger.warn(`提现待接入真实网关：worker=${workerId} amount=${amount} target=${target}`);
    return { workerId, amount, target, status: 'PENDING_GATEWAY' };
  }
}
