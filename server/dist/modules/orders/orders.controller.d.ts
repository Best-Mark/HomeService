import { Request } from 'express';
import { WorkersService } from '../workers/workers.service';
import { CheckInDto, CreateOrderDto, HallQuery } from './dto/order.dto';
import { OrdersService } from './orders.service';
interface AuthedRequest extends Request {
    user: {
        id: number;
    };
}
export declare class OrdersController {
    private readonly orders;
    private readonly workers;
    constructor(orders: OrdersService, workers: WorkersService);
    createRetail(req: AuthedRequest, dto: CreateOrderDto): Promise<{
        id: number;
        orderNo: string;
        type: import("../../common/constants").OrderType;
        serviceType: string;
        description: string;
        amount: number;
        status: import("../../common/constants").OrderStatus;
        paymentStatus: import("../../common/constants").PaymentStatus;
        serviceAt: Date;
        address: string;
        workerId: number;
        grid: string;
        createdAt: Date;
    }>;
    publishLead(req: AuthedRequest, dto: CreateOrderDto): Promise<{
        id: number;
        orderNo: string;
        type: import("../../common/constants").OrderType;
        serviceType: string;
        description: string;
        amount: number;
        status: import("../../common/constants").OrderStatus;
        paymentStatus: import("../../common/constants").PaymentStatus;
        serviceAt: Date;
        address: string;
        workerId: number;
        grid: string;
        createdAt: Date;
    }>;
    hall(req: AuthedRequest, q: HallQuery): Promise<{
        id: number;
        orderNo: string;
        serviceType: string;
        summary: string;
        amount: number;
        serviceAt: Date;
        address: string;
        meters: number;
        distanceText: string;
        tags: string[];
    }[]>;
    mine(req: AuthedRequest): Promise<import("./entities/order.entity").Order[]>;
    workerMine(req: AuthedRequest): Promise<import("./entities/order.entity").Order[]>;
    recommend(id: number): Promise<{
        workerId: number;
        name: string;
        rating: number;
        distanceText: string;
        score: number;
        reasons: string[];
    }[]>;
    detail(id: number): Promise<{
        id: number;
        orderNo: string;
        type: import("../../common/constants").OrderType;
        serviceType: string;
        description: string;
        amount: number;
        status: import("../../common/constants").OrderStatus;
        paymentStatus: import("../../common/constants").PaymentStatus;
        serviceAt: Date;
        address: string;
        workerId: number;
        grid: string;
        createdAt: Date;
    }>;
    accept(req: AuthedRequest, id: number): Promise<{
        id: number;
        orderNo: string;
        type: import("../../common/constants").OrderType;
        serviceType: string;
        description: string;
        amount: number;
        status: import("../../common/constants").OrderStatus;
        paymentStatus: import("../../common/constants").PaymentStatus;
        serviceAt: Date;
        address: string;
        workerId: number;
        grid: string;
        createdAt: Date;
    }>;
    checkIn(req: AuthedRequest, id: number, dto: CheckInDto): Promise<{
        status: import("../../common/constants").OrderStatus.CHECKED_IN;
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
        status: import("../../common/constants").OrderStatus;
        paymentStatus: import("../../common/constants").PaymentStatus;
        serviceAt: Date;
        address: string;
        workerId: number;
        grid: string;
        createdAt: Date;
    }>;
    complete(req: AuthedRequest, id: number): Promise<{
        id: number;
        orderNo: string;
        type: import("../../common/constants").OrderType;
        serviceType: string;
        description: string;
        amount: number;
        status: import("../../common/constants").OrderStatus;
        paymentStatus: import("../../common/constants").PaymentStatus;
        serviceAt: Date;
        address: string;
        workerId: number;
        grid: string;
        createdAt: Date;
    }>;
}
export {};
