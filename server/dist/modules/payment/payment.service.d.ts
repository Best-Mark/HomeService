import { ConfigService } from '@nestjs/config';
import { Repository } from 'typeorm';
import { RefundRecord } from './entities/refund-record.entity';
export declare class PaymentService {
    private readonly config;
    private readonly refunds;
    private readonly logger;
    constructor(config: ConfigService, refunds: Repository<RefundRecord>);
    createPayment(orderId: number, amount: number, channel: 'wechat' | 'alipay' | 'corporate'): Promise<{
        orderId: number;
        channel: "wechat" | "alipay" | "corporate";
        amount: number;
        status: string;
        payParams: any;
        note: string;
    }>;
    handleNotify(payload: Record<string, unknown>): Promise<{
        handled: boolean;
    }>;
    refund(orderNo: string, amount: number, reason: string): Promise<{
        idempotencyKey: string;
        status: string;
        repeated: boolean;
        message: string;
    }>;
    withdraw(workerId: number, amount: number, target: 'bank' | 'wechat' | 'alipay'): Promise<{
        workerId: number;
        amount: number;
        target: "wechat" | "alipay" | "bank";
        status: string;
    }>;
}
