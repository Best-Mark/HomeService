import { WorkerStatus } from '../../../common/constants';
export declare class Worker {
    id: number;
    userId: number;
    certificateCode: string;
    realName: string;
    idCardHash: string | null;
    idCardEncrypted: string | null;
    verifiedAt: Date | null;
    idPhotoFront: string | null;
    idPhotoBack: string | null;
    skills: string[] | null;
    serviceGrids: string[] | null;
    rating: string;
    completedOrders: number;
    reviewCount: number;
    etaMinutes: number;
    status: WorkerStatus;
    latitude: number | null;
    longitude: number | null;
    locationUpdatedAt: Date | null;
    createdAt: Date;
    updatedAt: Date;
}
