import { ConfigService } from '@nestjs/config';
import { DataSource, Repository } from 'typeorm';
import { OrdersService } from '../orders/orders.service';
import { SettlementService } from '../settlement/settlement.service';
import { UsersService } from '../users/users.service';
import { SystemLog } from './entities/system-log.entity';
export interface HealResult {
    ok: boolean;
    checks: Array<{
        name: string;
        status: 'ok' | 'fixed' | 'skipped' | 'failed';
        detail: string;
    }>;
    at: string;
}
export declare class SelfHealService {
    private readonly dataSource;
    private readonly config;
    private readonly users;
    private readonly orders;
    private readonly settlements;
    private readonly logs;
    private readonly logger;
    private running;
    constructor(dataSource: DataSource, config: ConfigService, users: UsersService, orders: OrdersService, settlements: SettlementService, logs: Repository<SystemLog>);
    heal(trigger?: string): Promise<HealResult>;
    private checkDbConnectivity;
    private ensureTables;
    private runSchemaMigrations;
    private ensureAdmin;
    private ensureSeedConfigs;
    private ensureRuntimeSnapshot;
    private expireDirectOrders;
    private expireLeads;
    private recoverStuckOrders;
    private autoConfirmAcceptance;
    private resetStaleWorkers;
    scheduledHeal(): Promise<void>;
    log(status: string, message: string, detail: string | null, kind?: string): Promise<void>;
    getLogs(limit?: number, kind?: string): Promise<SystemLog[]>;
    lastHeal(): Promise<SystemLog>;
}
