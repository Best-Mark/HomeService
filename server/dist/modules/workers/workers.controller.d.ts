import { Request } from 'express';
import { ClaimCertificateDto, IdentityOcrDto, IdentityPhotoQuery, LocationDto, NearbyQuery, RegisterWorkerDto, UpdateWorkerDto, VerifyIdentityDto, WorkerStatusDto } from './dto/worker.dto';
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
    }>;
    me(req: AuthedRequest): Promise<{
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
    }>;
    claim(req: AuthedRequest, dto: ClaimCertificateDto): Promise<{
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
    }>;
    uploadIdentityPhoto(req: AuthedRequest, q: IdentityPhotoQuery, file: {
        originalname: string;
        buffer: Buffer;
        mimetype: string;
    } | undefined): Promise<{
        token: string;
        side: import("./identity-assist.service").IdentitySide;
        size: number;
    }>;
    recognizeIdentity(req: AuthedRequest, dto: IdentityOcrDto): Promise<import("./identity-assist.service").IdentityOcrResult>;
    verifyIdentity(req: AuthedRequest, dto: VerifyIdentityDto): Promise<{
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
    }>;
    update(req: AuthedRequest, dto: UpdateWorkerDto): Promise<{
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
        reviewCount: number;
        meters: number;
        distanceText: string;
        etaMinutes: number;
        grid: string;
    }[]>;
    favorite(req: AuthedRequest, workerId: number): Promise<{
        workerId: number;
        favorited: boolean;
        fans: number;
    }>;
    unfavorite(req: AuthedRequest, workerId: number): Promise<{
        workerId: number;
        favorited: boolean;
        fans: number;
    }>;
    myFavorites(req: AuthedRequest): Promise<{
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
    }[]>;
    favoriteStatus(req: AuthedRequest, workerId: number): Promise<{
        workerId: number;
        favorited: boolean;
        fans: number;
    }>;
    fansCount(workerId: number): Promise<{
        workerId: number;
        fans: number;
    }>;
}
export {};
