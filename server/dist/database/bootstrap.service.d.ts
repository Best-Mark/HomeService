import { OnApplicationBootstrap } from '@nestjs/common';
import { SelfHealService } from '../modules/system/self-heal.service';
export declare class BootstrapService implements OnApplicationBootstrap {
    private readonly heal;
    private readonly logger;
    constructor(heal: SelfHealService);
    onApplicationBootstrap(): Promise<void>;
}
