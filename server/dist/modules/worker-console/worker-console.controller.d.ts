import type { Request } from 'express';
import { OrderStatus, UserRole } from '../../common/constants';
import { OrdersService } from '../orders/orders.service';
import { SettlementService } from '../settlement/settlement.service';
import { WithdrawalsService } from '../withdrawals/withdrawals.service';
import { WorkerServicesService } from '../worker-services/worker-services.service';
import { WorkersService } from '../workers/workers.service';
interface AuthedRequest extends Request {
    user: {
        id: number;
        roles: UserRole[];
    };
}
export declare class WorkerConsoleController {
    private readonly workers;
    private readonly orders;
    private readonly settlements;
    private readonly withdrawals;
    private readonly services;
    constructor(workers: WorkersService, orders: OrdersService, settlements: SettlementService, withdrawals: WithdrawalsService, services: WorkerServicesService);
    overview(req: AuthedRequest): Promise<{
        worker: {
            id: number;
            userId: number;
            certificateCode: string;
            realName: string;
            idCardMasked: string;
            identityVerified: boolean;
            verifiedAt: Date;
            identityPhotos: {
                front: boolean;
                back: boolean;
            };
            skills: string[];
            rating: number;
            reviewCount: number;
            completedOrders: number;
            status: import("../../common/constants").WorkerStatus;
            latitude: number;
            longitude: number;
            createdAt: Date;
        };
        wallet: {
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
        };
        counts: {
            ongoing: number;
            toCheckIn: number;
            completed: number;
        };
        recentOrders: any[];
        serviceCount: number;
        onlineServiceCount: number;
    }>;
    listOrders(req: AuthedRequest): Promise<any[]>;
    orderDetail(req: AuthedRequest, id: number): Promise<any>;
    accept(req: AuthedRequest, id: number): Promise<{
        id: number;
        orderNo: string;
        type: import("../../common/constants").OrderType;
        serviceType: string;
        description: string;
        amount: number;
        status: OrderStatus;
        paymentStatus: import("../../common/constants").PaymentStatus;
        serviceAt: Date;
        acceptedAt: Date;
        checkedInAt: Date;
        startedAt: Date;
        completedAt: Date;
        confirmedAt: Date;
        expiresAt: Date;
        address: string;
        matchRadius: number;
        workerId: number;
        assignMode: number;
        preferredWorkerId: number;
        directState: number;
        decisionDeadline: Date;
        directConfirmDeadline: Date;
        grid: string;
        createdAt: Date;
    }>;
    checkIn(req: AuthedRequest, id: number, dto: {
        lat: number;
        lng: number;
    }): Promise<{
        status: OrderStatus.CHECKED_IN;
        ok: boolean;
        meters: number;
        radius: number;
    }>;
    start(req: AuthedRequest, id: number): Promise<{
        id: number;
        orderNo: string;
        type: import("../../common/constants").OrderType;
        serviceType: string;
        description: string;
        amount: number;
        status: OrderStatus;
        paymentStatus: import("../../common/constants").PaymentStatus;
        serviceAt: Date;
        acceptedAt: Date;
        checkedInAt: Date;
        startedAt: Date;
        completedAt: Date;
        confirmedAt: Date;
        expiresAt: Date;
        address: string;
        matchRadius: number;
        workerId: number;
        assignMode: number;
        preferredWorkerId: number;
        directState: number;
        decisionDeadline: Date;
        directConfirmDeadline: Date;
        grid: string;
        createdAt: Date;
    }>;
    finish(req: AuthedRequest, id: number): Promise<{
        order: {
            id: number;
            orderNo: string;
            type: import("../../common/constants").OrderType;
            serviceType: string;
            description: string;
            amount: number;
            status: OrderStatus;
            paymentStatus: import("../../common/constants").PaymentStatus;
            serviceAt: Date;
            acceptedAt: Date;
            checkedInAt: Date;
            startedAt: Date;
            completedAt: Date;
            confirmedAt: Date;
            expiresAt: Date;
            address: string;
            matchRadius: number;
            workerId: number;
            assignMode: number;
            preferredWorkerId: number;
            directState: number;
            decisionDeadline: Date;
            directConfirmDeadline: Date;
            grid: string;
            createdAt: Date;
        };
        settlement: any;
    }>;
    private decorateOrders;
}
export {};
