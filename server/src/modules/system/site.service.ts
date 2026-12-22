import { Injectable, Logger } from '@nestjs/common';
import { UsersService } from '../users/users.service';
import { bakeSeoIndex } from '../../scripts/gen-seo-index';
import { UpdateSiteDto } from './dto/site.dto';
import { SelfHealService } from './self-heal.service';
import {
  DEFAULT_SITE_INFO,
  PUBLIC_CONFIG_KEYS,
  SITE_CONFIG_KEY,
  SiteInfo,
  normalizeSiteInfo,
  sanitizeSiteInfo,
} from './site-config';

/** 网站管理：DB 为唯一真相源，保存后立即重烘 SEO，失败只告警不影响保存主流程 */
@Injectable()
export class SiteService {
  private readonly logger = new Logger(SiteService.name);

  constructor(
    private readonly users: UsersService,
    private readonly heal: SelfHealService,
  ) {}

  async get(): Promise<SiteInfo> {
    return normalizeSiteInfo(await this.users.getConfig(SITE_CONFIG_KEY));
  }

  /** 匿名公开配置：白名单之外的键一律返回 null（不暴露任何业务配置） */
  async publicConfig(key: string): Promise<SiteInfo | null> {
    if (!PUBLIC_CONFIG_KEYS.has(key)) return null;
    return this.get();
  }

  /** 种子默认：由 UsersService 的 ensureSeedConfigs 幂等补齐（不覆盖已改值） */
  defaultInfo(): SiteInfo {
    return { ...DEFAULT_SITE_INFO };
  }

  async save(dto: UpdateSiteDto): Promise<SiteInfo> {
    const value = sanitizeSiteInfo(dto);
    await this.users.setConfig(SITE_CONFIG_KEY, JSON.stringify(value));

    // 保存后立即重烘：nginx 静态直出 dist/index.html，不重烘要等下次部署才生效
    setImmediate(() => {
      bakeSeoIndex()
        .then((r) => this.heal.log('success', '网站配置已保存并烘焙 SEO', JSON.stringify(r), 'site'))
        .catch((e) => {
          const message = `SEO 烘焙失败：${(e as Error).message}`;
          this.logger.warn(message);
          void this.heal.log('warning', message.slice(0, 255), null, 'site');
        });
    });
    return value;
  }
}
