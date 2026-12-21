import { ConfigService } from '@nestjs/config';
import { DataSource, Repository } from 'typeorm';
import { Team } from '../teams/entities/team.entity';
import { UsersService } from '../users/users.service';
import { Order } from '../orders/entities/order.entity';
import { Settlement } from './entities/settlement.entity';
export declare class SettlementService {
    private readonly settlements;
    private readonly orders;
    private readonly teams;
    private readonly dataSource;
    private readonly users;
    private readonly config;
    private readonly logger;
    constructor(settlements: Repository<Settlement>, orders: Repository<Order>, teams: Repository<Team>, dataSource: DataSource, users: UsersService, config: ConfigService);
    settleOrder(orderId: number): Promise<{
        reused: boolean;
        settlements: {
            workerId: number;
            amount: number;
        }[];
    } | {
        reused: boolean;
        settlements: Settlement[];
    }>;
    byOrder(orderId: number): Promise<Settlement[]>;
    byWorker(workerId: number): Promise<Settlement[]>;
    releaseRetention(batch: string): Promise<{
        released: number;
    }>;
}
