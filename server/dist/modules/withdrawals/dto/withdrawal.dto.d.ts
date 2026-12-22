import { WithdrawalTarget } from '../../../common/constants';
export declare class BindWithdrawalAccountDto {
    target: WithdrawalTarget;
    account: string;
    accountName: string;
    bankName?: string;
}
export declare class ApplyWithdrawalDto {
    amount: number;
    target: WithdrawalTarget;
    remark?: string;
}
export declare class WithdrawalDecisionDto {
    remark?: string;
}
