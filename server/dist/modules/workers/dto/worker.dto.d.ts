import { WorkerStatus } from '../../../common/constants';
export declare class RegisterWorkerDto {
    certificateCode: string;
    phone: string;
    realName?: string;
    skills: string[];
    idCardEncrypted?: string;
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
