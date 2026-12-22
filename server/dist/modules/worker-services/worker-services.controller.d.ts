import type { Request } from 'express';
import { UserRole } from '../../common/constants';
import { CreateWorkerServiceDto, PublicWorkerServicesQueryDto, UpdateWorkerServiceDto, WorkerServiceStatusDto } from './dto/worker-service.dto';
import { WorkerServicesService } from './worker-services.service';
interface AuthedRequest extends Request {
    user: {
        id: number;
        roles: UserRole[];
    };
}
export declare class WorkerServicesController {
    private readonly services;
    constructor(services: WorkerServicesService);
    mine(req: AuthedRequest): Promise<{
        shareUrl: string;
        id: number;
        title: string;
        serviceType: string;
        description: string;
        price: number;
        durationHours: number;
        coverUrl: string;
        promoCode: string;
        status: import("../../common/constants").WorkerServiceStatus;
        viewCount: number;
        orderCount: number;
        createdAt: Date;
        updatedAt: Date;
    }[]>;
    create(req: AuthedRequest, dto: CreateWorkerServiceDto): Promise<{
        id: number;
        title: string;
        serviceType: string;
        description: string;
        price: number;
        durationHours: number;
        coverUrl: string;
        promoCode: string;
        status: import("../../common/constants").WorkerServiceStatus;
        viewCount: number;
        orderCount: number;
        createdAt: Date;
        updatedAt: Date;
    }>;
    update(req: AuthedRequest, id: number, dto: UpdateWorkerServiceDto): Promise<{
        id: number;
        title: string;
        serviceType: string;
        description: string;
        price: number;
        durationHours: number;
        coverUrl: string;
        promoCode: string;
        status: import("../../common/constants").WorkerServiceStatus;
        viewCount: number;
        orderCount: number;
        createdAt: Date;
        updatedAt: Date;
    }>;
    setStatus(req: AuthedRequest, id: number, dto: WorkerServiceStatusDto): Promise<{
        id: number;
        title: string;
        serviceType: string;
        description: string;
        price: number;
        durationHours: number;
        coverUrl: string;
        promoCode: string;
        status: import("../../common/constants").WorkerServiceStatus;
        viewCount: number;
        orderCount: number;
        createdAt: Date;
        updatedAt: Date;
    }>;
    remove(req: AuthedRequest, id: number): Promise<{
        id: number;
        removed: boolean;
    }>;
    publicList(query: PublicWorkerServicesQueryDto): Promise<any[]>;
    detail(promoCode: string): Promise<{
        id: number;
        title: string;
        serviceType: string;
        description: string;
        price: number;
        durationHours: number;
        coverUrl: string;
        promoCode: string;
        status: import("../../common/constants").WorkerServiceStatus;
        worker: {
            name: string;
            rating: number;
            completedOrders: number;
            skills: string[];
        };
    }>;
}
export {};
