import { WithdrawalStatus } from '../../../common/constants';
export declare class Withdrawal {
    id: number;
    withdrawalNo: string;
    workerId: number;
    amount: string;
    fee: string;
    status: WithdrawalStatus;
    target: string;
    accountSnapshot: string;
    accountName: string | null;
    remark: string | null;
    paidAt: Date | null;
    requestedAt: Date;
    updatedAt: Date;
}
