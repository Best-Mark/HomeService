import { Body, Controller, Post, Req } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { Request } from 'express';
import { Public } from '../../common/decorators/public.decorator';
import { PaymentService } from './payment.service';

interface AuthedRequest extends Request {
  user: { id: number };
}

@ApiTags('支付/提现')
@Controller('payments')
export class PaymentController {
  constructor(private readonly payments: PaymentService) {}

  @Post('create')
  @ApiOperation({ summary: '创建支付单（占位，待接入微信支付 V3）' })
  create(@Body() dto: { orderId: number; amount: number; channel: 'wechat' | 'alipay' | 'corporate' }) {
    return this.payments.createPayment(Number(dto.orderId), dto.amount, dto.channel);
  }

  @Public()
  @Post('notify')
  @ApiOperation({ summary: '支付结果回调（占位，生产必须验签）' })
  notify(@Body() payload: Record<string, unknown>) {
    return this.payments.handleNotify(payload);
  }

  @Post('withdraw')
  @ApiOperation({ summary: '师傅提现（占位）' })
  withdraw(@Req() req: AuthedRequest, @Body() dto: { amount: number; target: 'bank' | 'wechat' | 'alipay' }) {
    return this.payments.withdraw(req.user.id, dto.amount, dto.target);
  }
}
