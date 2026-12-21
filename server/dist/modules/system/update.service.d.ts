import { ConfigService } from '@nestjs/config';
import { SelfHealService } from './self-heal.service';
interface StepResult {
    step: string;
    status: 'ok' | 'failed' | 'skipped';
    detail: string;
    seconds: number;
}
export interface UpdateResult {
    startedAt: string;
    finishedAt?: string;
    status: 'running' | 'success' | 'failed';
    steps: StepResult[];
    restartScheduled: boolean;
}
export declare class UpdateService {
    private readonly config;
    private readonly heal;
    private readonly logger;
    private busy;
    private lastResult;
    constructor(config: ConfigService, heal: SelfHealService);
    get enabled(): boolean;
    private get root();
    currentVersion(): string;
    status(): {
        enabled: boolean;
        busy: boolean;
        repo: string;
        branch: string;
        currentVersion: string;
        root: string;
        lastResult: UpdateResult;
    };
    checkLatest(): Promise<{
        hasUpdate: boolean;
        latest: string | null;
        url: string | null;
        note?: string;
    }>;
    run(): Promise<UpdateResult>;
    private runStep;
    private scheduleRestart;
    private compareVersion;
}
export {};
