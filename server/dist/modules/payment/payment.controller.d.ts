import { Request } from 'express';
import { PaymentService } from './payment.service';
interface AuthedRequest extends Request {
    user: {
        id: number;
    };
}
export declare class PaymentController {
    private readonly payments;
    constructor(payments: PaymentService);
    create(dto: {
        orderId: number;
        amount: number;
        channel: 'wechat' | 'alipay' | 'corporate';
    }): Promise<{
        orderId: number;
        channel: "wechat" | "alipay" | "corporate";
        amount: number;
        status: string;
        payParams: any;
        note: string;
    }>;
    notify(payload: Record<string, unknown>): Promise<{
        handled: boolean;
    }>;
    withdraw(req: AuthedRequest, dto: {
        amount: number;
        target: 'bank' | 'wechat' | 'alipay';
    }): Promise<{
        workerId: number;
        amount: number;
        target: "wechat" | "alipay" | "bank";
        status: string;
    }>;
}
export {};
