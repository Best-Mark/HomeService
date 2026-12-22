import { WorkerServiceStatus } from '../../../common/constants';
export declare class CreateWorkerServiceDto {
    title: string;
    serviceType: string;
    description?: string;
    price: number;
    durationHours?: number;
    coverUrl?: string;
}
declare const UpdateWorkerServiceDto_base: import("@nestjs/common").Type<Partial<CreateWorkerServiceDto>>;
export declare class UpdateWorkerServiceDto extends UpdateWorkerServiceDto_base {
}
export declare class WorkerServiceStatusDto {
    status: WorkerServiceStatus;
}
export declare class PublicWorkerServicesQueryDto {
    serviceType?: string;
    limit?: number;
}
export {};
