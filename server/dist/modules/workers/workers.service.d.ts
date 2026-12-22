import { ConfigService } from '@nestjs/config';
import { Repository } from 'typeorm';
import { WorkerStatus } from '../../common/constants';
import { TrainingService } from '../training/training.service';
import { User } from '../users/entities/user.entity';
import { Worker } from './entities/worker.entity';
import { WorkerFavorite } from './entities/worker-favorite.entity';
import { IdentityAssistService, IdentitySide } from './identity-assist.service';
export interface RegisterWorkerInput {
    certificateCode: string;
    phone: string;
    realName?: string;
    idCard?: string;
    skills?: string[];
}
export interface VerifyIdentityInput {
    realName: string;
    idCard: string;
    frontToken?: string;
    backToken?: string;
}
export declare class WorkersService {
    private readonly workers;
    private readonly users;
    private readonly favorites;
    private readonly training;
    private readonly config;
    private readonly identityAssist;
    constructor(workers: Repository<Worker>, users: Repository<User>, favorites: Repository<WorkerFavorite>, training: TrainingService, config: ConfigService, identityAssist: IdentityAssistService);
    private assertIdCardUnique;
    private idCardFields;
    register(userId: number, dto: RegisterWorkerInput): Promise<{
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
        status: WorkerStatus;
        latitude: number;
        longitude: number;
        createdAt: Date;
    }>;
    uploadIdentityPhoto(userId: number, side: IdentitySide, file: {
        buffer: Buffer;
        mimetype: string;
    } | undefined): Promise<{
        token: string;
        side: IdentitySide;
        size: number;
    }>;
    recognizeIdentity(userId: number, token: string, side: IdentitySide): Promise<import("./identity-assist.service").IdentityOcrResult>;
    verifyIdentity(userId: number, dto: VerifyIdentityInput): Promise<{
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
        status: WorkerStatus;
        latitude: number;
        longitude: number;
        createdAt: Date;
    }>;
    claimCertificate(userId: number, dto: {
        certificateCode: string;
        phone: string;
    }): Promise<{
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
    markCompleted(workerId: number): Promise<void>;
    setReviewStats(workerId: number, rating: number, reviewCount: number): Promise<{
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
        status: WorkerStatus;
        latitude: number;
        longitude: number;
        createdAt: Date;
    }>;
    findNearby(lat: number, lng: number, radiusMeters?: number, skill?: string): Promise<{
        id: number;
        name: string;
        skills: string[];
        rating: number;
        completedOrders: number;
        reviewCount: number;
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
        status: WorkerStatus;
        latitude: number;
        longitude: number;
        createdAt: Date;
    }>;
    favorite(userId: number, workerId: number): Promise<{
        workerId: number;
        favorited: boolean;
        fans: number;
    }>;
    unfavorite(userId: number, workerId: number): Promise<{
        workerId: number;
        favorited: boolean;
        fans: number;
    }>;
    myFavorites(userId: number): Promise<{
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
        status: WorkerStatus;
        latitude: number;
        longitude: number;
        createdAt: Date;
    }[]>;
    favoriteStatus(userId: number, workerId: number): Promise<{
        workerId: number;
        favorited: boolean;
        fans: number;
    }>;
    fansCount(workerId: number): Promise<{
        workerId: number;
        fans: number;
    }>;
    private serialize;
}
