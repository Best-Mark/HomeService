import { LbsService } from './lbs.service';
declare class GeocodeQuery {
    address: string;
}
declare class DistanceQuery {
    lat1: number;
    lng1: number;
    lat2: number;
    lng2: number;
}
declare class FenceDto {
    currentLat: number;
    currentLng: number;
    targetLat: number;
    targetLng: number;
    radius?: number;
}
export declare class LbsController {
    private readonly lbs;
    constructor(lbs: LbsService);
    geocode(q: GeocodeQuery): Promise<{
        lat: number;
        lng: number;
    }>;
    distance(q: DistanceQuery): {
        meters: number;
        text: string;
        etaMinutes: number;
    };
    checkFence(dto: FenceDto): Promise<{
        ok: boolean;
        meters: number;
        radius: number;
    }>;
}
export {};
