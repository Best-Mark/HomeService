import { ConfigService } from '@nestjs/config';
import { UsersService } from '../users/users.service';
export declare class LbsService {
    private readonly config;
    private readonly users;
    private readonly logger;
    constructor(config: ConfigService, users: UsersService);
    geocode(address: string): Promise<{
        lat: number;
        lng: number;
    }>;
    distance(from: {
        lat: number;
        lng: number;
    }, to: {
        lat: number;
        lng: number;
    }): {
        meters: number;
        text: string;
        etaMinutes: number;
    };
    checkFence(current: {
        lat: number;
        lng: number;
    }, target: {
        lat: number;
        lng: number;
    }, radiusMeters?: number): Promise<{
        ok: boolean;
        meters: number;
        radius: number;
    }>;
    gridsFor(lat: number, lng: number, precision?: number): {
        center: string;
        candidates: string[];
    };
}
