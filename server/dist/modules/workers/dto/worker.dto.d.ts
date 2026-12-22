import { WorkerStatus } from '../../../common/constants';
export declare class RegisterWorkerDto {
    certificateCode: string;
    phone: string;
    realName?: string;
    skills?: string[];
    idCard?: string;
}
export declare class VerifyIdentityDto {
    realName: string;
    idCard: string;
    frontToken?: string;
    backToken?: string;
}
export declare class IdentityPhotoQuery {
    side: 'front' | 'back';
}
export declare class IdentityOcrDto {
    token: string;
    side: 'front' | 'back';
}
export declare class ClaimCertificateDto {
    certificateCode: string;
    phone: string;
}
export declare class UpdateWorkerDto {
    realName?: string;
    skills?: string[];
    serviceGrids?: string[];
}
export declare class WorkerStatusDto {
    status: WorkerStatus;
}
export declare class LocationDto {
    lat: number;
    lng: number;
}
export declare class NearbyQuery {
    lat: number;
    lng: number;
    radius?: number;
    skill?: string;
}
