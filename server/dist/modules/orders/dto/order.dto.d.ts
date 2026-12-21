export declare class CreateOrderDto {
    serviceType: string;
    description?: string;
    amount: number;
    serviceAt?: string;
    durationHours?: number;
    address?: string;
    latitude?: number;
    longitude?: number;
    attachments?: string[];
}
export declare class HallQuery {
    lat: number;
    lng: number;
    radius?: number;
    skill?: string;
}
export declare class CheckInDto {
    lat: number;
    lng: number;
}
