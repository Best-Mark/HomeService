import { WorkerServiceStatus } from '../../../common/constants';
export declare class WorkerService {
    id: number;
    workerId: number;
    title: string;
    serviceType: string;
    description: string | null;
    price: string;
    durationHours: number;
    coverUrl: string | null;
    promoCode: string;
    status: WorkerServiceStatus;
    viewCount: number;
    orderCount: number;
    createdAt: Date;
    updatedAt: Date;
}
