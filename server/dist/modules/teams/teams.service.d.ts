import { Repository } from 'typeorm';
import { Team } from './entities/team.entity';
export declare class TeamsService {
    private readonly teams;
    constructor(teams: Repository<Team>);
    create(orderId: number, leaderWorkerId: number, depositAmount?: number): Promise<Team>;
    join(teamId: number, workerId: number): Promise<{
        teamId: number;
        members: number[];
    }>;
    lock(teamId: number): Promise<{
        teamId: number;
        status: number;
    }>;
    detail(teamId: number): Promise<Team>;
}
