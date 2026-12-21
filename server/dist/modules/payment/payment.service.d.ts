import { ConfigService } from '@nestjs/config';
export declare class PaymentService {
    private readonly config;
    private readonly logger;
    constructor(config: ConfigService);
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
    withdraw(workerId: number, amount: number, target: 'bank' | 'wechat' | 'alipay'): Promise<{
        workerId: number;
        amount: number;
        target: "wechat" | "alipay" | "bank";
        status: string;
    }>;
}
