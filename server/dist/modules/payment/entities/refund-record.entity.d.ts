export declare class RefundRecord {
    id: number;
    idempotencyKey: string;
    orderNo: string;
    amount: string;
    reason: string;
    status: string;
    detail: string | null;
    createdAt: Date;
}
