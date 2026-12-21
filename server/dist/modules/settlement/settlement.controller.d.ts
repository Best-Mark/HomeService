import { Request } from 'express';
import { WorkersService } from '../workers/workers.service';
import { SettlementService } from './settlement.service';
interface AuthedRequest extends Request {
    user: {
        id: number;
    };
}
export declare class SettlementController {
    private readonly settlements;
    private readonly workers;
    constructor(settlements: SettlementService, workers: WorkersService);
    settle(id: number): Promise<{
        reused: boolean;
        settlements: {
            workerId: number;
            amount: number;
        }[];
    } | {
        reused: boolean;
        settlements: import("./entities/settlement.entity").Settlement[];
    }>;
    byOrder(id: number): Promise<import("./entities/settlement.entity").Settlement[]>;
    mine(req: AuthedRequest): Promise<import("./entities/settlement.entity").Settlement[]>;
    release(dto: {
        batch: string;
    }): Promise<{
        released: number;
    }>;
}
export {};
