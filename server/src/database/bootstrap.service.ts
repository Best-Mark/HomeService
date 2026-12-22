import { Injectable, Logger, OnApplicationBootstrap } from '@nestjs/common';
import { SelfHealService } from '../modules/system/self-heal.service';
import { bakeSeoIndex } from '../scripts/gen-seo-index';

/**
 * 启动自愈入口：委托给 SelfHealService 统一执行。
 * 启动时只补缺失、绝不覆盖运营已改的值；任何一步失败只告警不阻断启动。
 * 运行期由 SelfHealService 的定时任务 + 后台手动触发持续自补。
 */
@Injectable()
export class BootstrapService implements OnApplicationBootstrap {
  private readonly logger = new Logger(BootstrapService.name);

  constructor(private readonly heal: SelfHealService) {}

  async onApplicationBootstrap() {
    try {
      const result = await this.heal.heal('startup');
      const fixed = result.checks.filter((c) => c.status === 'fixed').length;
      const failed = result.checks.filter((c) => c.status === 'failed');
      if (failed.length) {
        this.logger.warn(`启动自愈部分失败：${failed.map((f) => `${f.name}(${f.detail})`).join('；')}`);
      } else {
        this.logger.log(`启动自愈完成：${fixed} 项修复，${result.checks.length} 项检查通过`);
      }
      // 启动也重烘一次 SEO：后台改配置后无需重启，但重启/发版后必须保证文件和 DB 一致
      setImmediate(() => {
        bakeSeoIndex()
          .then((r) => { if (r.ok) this.logger.log(`SEO 已烘焙：${r.title}`); })
          .catch((e) => this.logger.warn(`SEO 烘焙失败：${(e as Error).message}`));
      });
    } catch (e) {
      // 自愈失败不拖垮服务启动，但必须留可见日志（禁止静默吞错）
      this.logger.error(`启动自愈异常：${(e as Error).message}`, (e as Error).stack);
    }
  }
}
