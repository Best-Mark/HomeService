import { Request } from 'express';
import { UpdateSiteDto } from './dto/site.dto';
import { SiteService } from './site.service';
interface AuthedRequest extends Request {
    user: {
        id: number;
        roles: string[];
    };
}
export declare class SiteController {
    private readonly site;
    constructor(site: SiteService);
    publicConfig(key: string): Promise<import("./site-config").SiteInfo>;
    get(): Promise<import("./site-config").SiteInfo>;
    save(req: AuthedRequest, dto: UpdateSiteDto): Promise<import("./site-config").SiteInfo>;
}
export {};
