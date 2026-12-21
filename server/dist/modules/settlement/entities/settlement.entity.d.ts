import { SettlementStatus } from '../../../common/constants';
export declare class Settlement {
    id: number;
    settlementNo: string;
    orderId: number;
    workerId: number;
    amount: string;
    commissionRate: string;
    commissionAmount: string;
    workMinutes: number | null;
    status: SettlementStatus;
    retentionBatch: string | null;
    paidAt: Date | null;
    createdAt: Date;
    updatedAt: Date;
}
