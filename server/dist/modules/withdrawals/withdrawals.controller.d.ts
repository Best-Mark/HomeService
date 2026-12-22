import type { Request } from 'express';
import { UserRole, WithdrawalStatus } from '../../common/constants';
import { ApplyWithdrawalDto, BindWithdrawalAccountDto, WithdrawalDecisionDto } from './dto/withdrawal.dto';
import { WithdrawalsService } from './withdrawals.service';
interface AuthedRequest extends Request {
    user: {
        id: number;
        roles: UserRole[];
    };
}
export declare class WithdrawalsController {
    private readonly withdrawals;
    constructor(withdrawals: WithdrawalsService);
    wallet(req: AuthedRequest): Promise<{
        earned: string;
        unsettled: string;
        pendingAcceptance: string;
        withdrawn: string;
        available: string;
        pending: string;
        settlementCount: number;
        minAmount: number;
        dailyLimit: number;
        todayUsed: number;
    }>;
    account(req: AuthedRequest): Promise<{
        target: string;
        accountName: string;
        bankName: string;
        account: string;
    }[]>;
    bind(req: AuthedRequest, dto: BindWithdrawalAccountDto): Promise<{
        target: string;
        account: string;
        accountName: string;
        bankName: string;
    }>;
    apply(req: AuthedRequest, dto: ApplyWithdrawalDto): Promise<{
        id: number;
        withdrawalNo: string;
        amount: number;
        fee: number;
        status: WithdrawalStatus;
        target: string;
        account: string;
        accountName: string;
        remark: string;
        requestedAt: Date;
        paidAt: Date;
        updatedAt: Date;
    }>;
    mine(req: AuthedRequest): Promise<{
        id: number;
        withdrawalNo: string;
        amount: number;
        fee: number;
        status: WithdrawalStatus;
        target: string;
        account: string;
        accountName: string;
        remark: string;
        requestedAt: Date;
        paidAt: Date;
        updatedAt: Date;
    }[]>;
    cancel(req: AuthedRequest, id: number): Promise<{
        id: number;
        withdrawalNo: string;
        amount: number;
        fee: number;
        status: WithdrawalStatus;
        target: string;
        account: string;
        accountName: string;
        remark: string;
        requestedAt: Date;
        paidAt: Date;
        updatedAt: Date;
    }>;
}
export declare class AdminWithdrawalsController {
    private readonly withdrawals;
    constructor(withdrawals: WithdrawalsService);
    list(status?: string): Promise<{
        id: number;
        withdrawalNo: string;
        amount: number;
        fee: number;
        status: WithdrawalStatus;
        target: string;
        account: string;
        accountName: string;
        remark: string;
        requestedAt: Date;
        paidAt: Date;
        updatedAt: Date;
    }[]>;
    detail(id: number): Promise<{
        fullAccount: string;
        bankName: string;
        id: number;
        withdrawalNo: string;
        amount: number;
        fee: number;
        status: WithdrawalStatus;
        target: string;
        account: string;
        accountName: string;
        remark: string;
        requestedAt: Date;
        paidAt: Date;
        updatedAt: Date;
    }>;
    approve(id: number, dto: WithdrawalDecisionDto): Promise<{
        id: number;
        withdrawalNo: string;
        amount: number;
        fee: number;
        status: WithdrawalStatus;
        target: string;
        account: string;
        accountName: string;
        remark: string;
        requestedAt: Date;
        paidAt: Date;
        updatedAt: Date;
    }>;
    reject(id: number, dto: WithdrawalDecisionDto): Promise<{
        id: number;
        withdrawalNo: string;
        amount: number;
        fee: number;
        status: WithdrawalStatus;
        target: string;
        account: string;
        accountName: string;
        remark: string;
        requestedAt: Date;
        paidAt: Date;
        updatedAt: Date;
    }>;
}
export {};
