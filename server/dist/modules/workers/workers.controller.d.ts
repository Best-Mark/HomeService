import { Request } from 'express';
import { LocationDto, NearbyQuery, RegisterWorkerDto, UpdateWorkerDto, WorkerStatusDto } from './dto/worker.dto';
import { WorkersService } from './workers.service';
interface AuthedRequest extends Request {
    user: {
        id: number;
    };
}
export declare class WorkersController {
    private readonly workers;
    constructor(workers: WorkersService);
    register(req: AuthedRequest, dto: RegisterWorkerDto): Promise<{
        id: number;
        userId: number;
        certificateCode: string;
        realName: string;
        skills: string[];
        rating: number;
        completedOrders: number;
        status: import("../../common/constants").WorkerStatus;
        latitude: number;
        longitude: number;
        createdAt: Date;
    }>;
    me(req: AuthedRequest): Promise<{
        id: number;
        userId: number;
        certificateCode: string;
        realName: string;
        skills: string[];
        rating: number;
        completedOrders: number;
        status: import("../../common/constants").WorkerStatus;
        latitude: number;
        longitude: number;
        createdAt: Date;
    }>;
    update(req: AuthedRequest, dto: UpdateWorkerDto): Promise<{
        id: number;
        userId: number;
        certificateCode: string;
        realName: string;
        skills: string[];
        rating: number;
        completedOrders: number;
        status: import("../../common/constants").WorkerStatus;
        latitude: number;
        longitude: number;
        createdAt: Date;
    }>;
    setStatus(req: AuthedRequest, dto: WorkerStatusDto): Promise<{
        status: import("../../common/constants").WorkerStatus;
    }>;
    reportLocation(req: AuthedRequest, dto: LocationDto): Promise<{
        grid: string;
        reportedAt: Date;
    }>;
    nearby(q: NearbyQuery): Promise<{
        id: number;
        name: string;
        skills: string[];
        rating: number;
        completedOrders: number;
        meters: number;
        distanceText: string;
        etaMinutes: number;
        grid: string;
    }[]>;
}
export {};
