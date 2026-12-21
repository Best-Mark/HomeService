import { Request } from 'express';
import { WorkersService } from '../workers/workers.service';
import { TeamsService } from './teams.service';
interface AuthedRequest extends Request {
    user: {
        id: number;
    };
}
export declare class TeamsController {
    private readonly teams;
    private readonly workers;
    constructor(teams: TeamsService, workers: WorkersService);
    create(req: AuthedRequest, dto: {
        orderId: number;
        depositAmount?: number;
    }): Promise<import("./entities/team.entity").Team>;
    join(req: AuthedRequest, id: number): Promise<{
        teamId: number;
        members: number[];
    }>;
    lock(id: number): Promise<{
        teamId: number;
        status: number;
    }>;
    detail(id: number): Promise<import("./entities/team.entity").Team>;
}
export {};
