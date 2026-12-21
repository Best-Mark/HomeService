import { Repository } from 'typeorm';
import { WorkerStatus } from '../../common/constants';
import { TrainingService } from '../training/training.service';
import { User } from '../users/entities/user.entity';
import { Worker } from './entities/worker.entity';
export interface RegisterWorkerInput {
    certificateCode: string;
    phone: string;
    realName?: string;
    skills: string[];
    idCardEncrypted?: string;
}
export declare class WorkersService {
    private readonly workers;
    private readonly users;
    private readonly training;
    constructor(workers: Repository<Worker>, users: Repository<User>, training: TrainingService);
    register(userId: number, dto: RegisterWorkerInput): Promise<{
        id: number;
        userId: number;
        certificateCode: string;
        realName: string;
        skills: string[];
        rating: number;
        completedOrders: number;
        status: WorkerStatus;
        latitude: number;
        longitude: number;
        createdAt: Date;
    }>;
    me(userId: number): Promise<{
        id: number;
        userId: number;
        certificateCode: string;
        realName: string;
        skills: string[];
        rating: number;
        completedOrders: number;
        status: WorkerStatus;
        latitude: number;
        longitude: number;
        createdAt: Date;
    }>;
    updateProfile(userId: number, patch: {
        realName?: string;
        skills?: string[];
        serviceGrids?: string[];
    }): Promise<{
        id: number;
        userId: number;
        certificateCode: string;
        realName: string;
        skills: string[];
        rating: number;
        completedOrders: number;
        status: WorkerStatus;
        latitude: number;
        longitude: number;
        createdAt: Date;
    }>;
    setStatus(userId: number, status: WorkerStatus): Promise<{
        status: WorkerStatus;
    }>;
    reportLocation(userId: number, lat: number, lng: number): Promise<{
        grid: string;
        reportedAt: Date;
    }>;
    findNearby(lat: number, lng: number, radiusMeters?: number, skill?: string): Promise<{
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
    findById(id: number): Promise<{
        id: number;
        userId: number;
        certificateCode: string;
        realName: string;
        skills: string[];
        rating: number;
        completedOrders: number;
        status: WorkerStatus;
        latitude: number;
        longitude: number;
        createdAt: Date;
    }>;
    private serialize;
}
