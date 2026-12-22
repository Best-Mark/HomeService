import { UsersService } from '../users/users.service';
import { UpdateSiteDto } from './dto/site.dto';
import { SelfHealService } from './self-heal.service';
import { SiteInfo } from './site-config';
export declare class SiteService {
    private readonly users;
    private readonly heal;
    private readonly logger;
    constructor(users: UsersService, heal: SelfHealService);
    get(): Promise<SiteInfo>;
    publicConfig(key: string): Promise<SiteInfo | null>;
    defaultInfo(): SiteInfo;
    save(dto: UpdateSiteDto): Promise<SiteInfo>;
}
