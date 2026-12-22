import { Repository } from 'typeorm';
import { WorkerServiceStatus } from '../../common/constants';
import { UsersService } from '../users/users.service';
import { WorkersService } from '../workers/workers.service';
import { CreateWorkerServiceDto, UpdateWorkerServiceDto } from './dto/worker-service.dto';
import { WorkerService } from './entities/worker-service.entity';
export declare class WorkerServicesService {
    private readonly services;
    private readonly workers;
    private readonly users;
    constructor(services: Repository<WorkerService>, workers: WorkersService, users: UsersService);
    mine(userId: number): Promise<{
        id: number;
        title: string;
        serviceType: string;
        description: string;
        price: number;
        durationHours: number;
        coverUrl: string;
        promoCode: string;
        status: WorkerServiceStatus;
        viewCount: number;
        orderCount: number;
        createdAt: Date;
        updatedAt: Date;
    }[]>;
    create(userId: number, dto: CreateWorkerServiceDto): Promise<{
        id: number;
        title: string;
        serviceType: string;
        description: string;
        price: number;
        durationHours: number;
        coverUrl: string;
        promoCode: string;
        status: WorkerServiceStatus;
        viewCount: number;
        orderCount: number;
        createdAt: Date;
        updatedAt: Date;
    }>;
    update(userId: number, id: number, dto: UpdateWorkerServiceDto): Promise<{
        id: number;
        title: string;
        serviceType: string;
        description: string;
        price: number;
        durationHours: number;
        coverUrl: string;
        promoCode: string;
        status: WorkerServiceStatus;
        viewCount: number;
        orderCount: number;
        createdAt: Date;
        updatedAt: Date;
    }>;
    setStatus(userId: number, id: number, status: WorkerServiceStatus): Promise<{
        id: number;
        title: string;
        serviceType: string;
        description: string;
        price: number;
        durationHours: number;
        coverUrl: string;
        promoCode: string;
        status: WorkerServiceStatus;
        viewCount: number;
        orderCount: number;
        createdAt: Date;
        updatedAt: Date;
    }>;
    remove(userId: number, id: number): Promise<{
        id: number;
        removed: boolean;
    }>;
    publicList(serviceType?: string, limit?: number): Promise<any[]>;
    publicByCode(promoCode: string): Promise<{
        id: number;
        title: string;
        serviceType: string;
        description: string;
        price: number;
        durationHours: number;
        coverUrl: string;
        promoCode: string;
        status: WorkerServiceStatus;
        worker: {
            name: string;
            rating: number;
            completedOrders: number;
            skills: string[];
        };
    }>;
    private owned;
    private serialize;
}
