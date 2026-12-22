export declare class CreateOrderDto {
    serviceType: string;
    description?: string;
    amount: number;
    serviceAt?: string;
    durationHours?: number;
    address?: string;
    latitude?: number;
    longitude?: number;
    matchRadius?: number;
    validHours?: number;
    attachments?: string[];
    preferredWorkerId?: number;
}
export declare class DecideDto {
    action: 'rematch' | 'republish';
}
export declare class DirectDecisionDto {
    action: 'confirm' | 'reject';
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
