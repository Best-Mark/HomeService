import { ConfigService } from '@nestjs/config';
import { Request } from 'express';
import { SelfHealService } from './self-heal.service';
import { UpdateService } from './update.service';
interface AuthedRequest extends Request {
    user: {
        id: number;
        roles: string[];
    };
}
export declare class SystemController {
    private readonly heal;
    private readonly update;
    private readonly config;
    constructor(heal: SelfHealService, update: UpdateService, config: ConfigService);
    health(): Promise<{
        lastHeal: import("./entities/system-log.entity").SystemLog;
        logs: import("./entities/system-log.entity").SystemLog[];
        uptimeSeconds: number;
        now: string;
    }>;
    logs(body?: {
        kind?: string;
        limit?: number;
    }): Promise<import("./entities/system-log.entity").SystemLog[]>;
    triggerHeal(req: AuthedRequest): Promise<import("./self-heal.service").HealResult>;
    updateStatus(): {
        enabled: boolean;
        busy: boolean;
        repo: string;
        branch: string;
        currentVersion: string;
        root: string;
        lastResult: import("./update.service").UpdateResult;
    };
    checkUpdate(req: AuthedRequest): Promise<{
        hasUpdate: boolean;
        latest: string | null;
        url: string | null;
        note?: string;
    }>;
    runUpdate(req: AuthedRequest, body: {
        token?: string;
    }): Promise<import("./update.service").UpdateResult>;
    private assertAdmin;
}
export {};
