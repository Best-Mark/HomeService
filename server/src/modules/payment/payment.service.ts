import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { BizException, BizCode } from '../../common/responses/biz.exception';
import { RefundRecord } from './entities/refund-record.entity';

/**
 * 支付网关占位层：微信支付（服务商分账）/ 对公打款。
 * 真实签名与回调验签在生产接入时补齐；这里先把接口契约与错误口径固定下来，
 * 避免业务模块直接耦合支付 SDK。
 */
@Injectable()
export class PaymentService {
  private readonly logger = new Logger(PaymentService.name);

  constructor(
    private readonly config: ConfigService,
    @InjectRepository(RefundRecord) private readonly refunds: Repository<RefundRecord>,
  ) {}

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

  /**
   * 退款：以 orderNo+reason 为幂等键，重复调用直接返回既有记录，绝不重复退款。
   * 网关未接入时落 PENDING_GATEWAY 并给明确文案，接入后按同一幂等键补发。
   */
  async refund(orderNo: string, amount: number, reason: string) {
    if (!orderNo || !Number.isFinite(amount) || amount <= 0) {
      throw new BizException('退款参数不正确', BizCode.SETTLE_FAILED);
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

    const mchId = this.config.get<string>('pay.mchId');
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

  /** 提现打款：打至银行卡/微信零钱，对公账期由国家结算模块驱动。 */
  async withdraw(workerId: number, amount: number, target: 'bank' | 'wechat' | 'alipay') {
    if (amount <= 0) throw new BizException('提现金额必须大于 0', BizCode.SETTLE_FAILED);
    // TODO(prod): 对接代发/付款到零钱接口 + 风控限额校验
    this.logger.warn(`提现待接入真实网关：worker=${workerId} amount=${amount} target=${target}`);
    return { workerId, amount, target, status: 'PENDING_GATEWAY' };
  }
}
