import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { execFile } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { promisify } from 'node:util';
import { SelfHealService } from './self-heal.service';

const execFileAsync = promisify(execFile);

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

/**
 * 系统更新：git pull → 各端依赖 → 构建 → 延时重启。
 * 强制约束：外部命令 execFile 必须超时 + try/catch + 明确错误；成对防重入；全程留痕。
 * 默认关闭（UPDATE_ENABLED），且需额外 UPDATE_TOKEN，双重守卫。
 */
@Injectable()
export class UpdateService {
  private readonly logger = new Logger(UpdateService.name);
  private busy = false;
  private lastResult: UpdateResult | null = null;

  constructor(
    private readonly config: ConfigService,
    private readonly heal: SelfHealService,
  ) {}

  get enabled() {
    return this.config.get<boolean>('system.updateEnabled') === true;
  }

  private get root() {
    const configured = this.config.get<string>('system.updateRoot');
    return resolve(configured || resolve(process.cwd(), '..'));
  }

  /** 当前版本（读 server/package.json，与 .env APP_VERSION 互为兜底）。 */
  currentVersion(): string {
    const envVersion = this.config.get<string>('system.version');
    if (envVersion && envVersion !== '0.1.0') return envVersion;
    try {
      const pkg = JSON.parse(readFileSync(resolve(__dirname, '../../../package.json'), 'utf8'));
      return pkg.version ?? envVersion;
    } catch {
      return envVersion || 'unknown';
    }
  }

  /** 状态总览：不触发任何命令，供后台首屏展示。 */
  status() {
    return {
      enabled: this.enabled,
      busy: this.busy,
      repo: this.config.get<string>('system.repo') || '',
      branch: this.config.get<string>('system.branch') || 'main',
      currentVersion: this.currentVersion(),
      root: this.root,
      lastResult: this.lastResult,
    };
  }

  /** 检查 GitHub releases 最新版本（带 8s 超时；仓库未配置则返回提示）。 */
  async checkLatest(): Promise<{ hasUpdate: boolean; latest: string | null; url: string | null; note?: string }> {
    const repo = this.config.get<string>('system.repo');
    if (!repo) {
      return { hasUpdate: false, latest: null, url: null, note: '未配置 UPDATE_REPO，跳过远端检查' };
    }
    try {
      const res = await fetch(`https://api.github.com/repos/${repo}/releases/latest`, {
        headers: { 'User-Agent': 'home-service-updater', Accept: 'application/vnd.github+json' },
        signal: AbortSignal.timeout(8000),
      });
      if (!res.ok) throw new Error(`GitHub 返回 ${res.status}`);
      const data: any = await res.json();
      const latest = String(data.tag_name ?? '').replace(/^v/, '');
      const current = this.currentVersion();
      return {
        hasUpdate: !!latest && this.compareVersion(latest, current) > 0,
        latest: latest || null,
        url: data.html_url ?? null,
      };
    } catch (e) {
      const msg = `远端版本检查失败：${(e as Error).message}`;
      this.logger.warn(msg);
      await this.heal.log('warning', msg, null, 'check');
      return { hasUpdate: false, latest: null, url: null, note: msg };
    }
  }

  /** 执行更新流水线；成对防重入：busy 守卫 + 开关守卫（token 在 controller 校验）。 */
  async run(): Promise<UpdateResult> {
    if (!this.enabled) {
      return { startedAt: new Date().toISOString(), status: 'failed', steps: [{ step: 'guard', status: 'failed', detail: '系统更新未开启（UPDATE_ENABLED=false）', seconds: 0 }], restartScheduled: false };
    }
    if (this.busy) {
      return { startedAt: new Date().toISOString(), status: 'failed', steps: [{ step: 'guard', status: 'skipped', detail: '已有更新任务在执行', seconds: 0 }], restartScheduled: false };
    }

    this.busy = true;
    const result: UpdateResult = { startedAt: new Date().toISOString(), status: 'running', steps: [], restartScheduled: false };
    this.lastResult = result;
    await this.heal.log('running', '系统更新开始', this.root, 'update');

    try {
      const branch = this.config.get<string>('system.branch') || 'main';

      // 步骤 1：拉取代码
      result.steps.push(await this.runStep('git pull', ['pull', '--ff-only', 'origin', branch], 120));

      // 步骤 2-4：各端依赖 + 构建（前端/后台产物随仓库走；失败则中止，不半途重启）
      result.steps.push(await this.runStep('server install', ['install', '--no-audit', '--no-fund'], 240, 'server'));
      result.steps.push(await this.runStep('server build', ['run', 'build'], 120, 'server'));
      result.steps.push(await this.runStep('admin install', ['install', '--no-audit', '--no-fund'], 240, 'admin'));
      result.steps.push(await this.runStep('admin build', ['run', 'build'], 120, 'admin'));
      result.steps.push(await this.runStep('client install', ['install', '--no-audit', '--no-fund'], 240, 'client'));
      result.steps.push(await this.runStep('client build', ['run', 'build'], 120, 'client'));

      const failed = result.steps.filter((s) => s.status === 'failed');
      result.finishedAt = new Date().toISOString();
      if (failed.length) {
        result.status = 'failed';
        await this.heal.log('failed', `系统更新失败：${failed.map((f) => f.step).join(',')}`, JSON.stringify(failed), 'update');
        return result;
      }

      result.status = 'success';
      await this.heal.log('success', '系统更新成功，将延时重启', JSON.stringify(result.steps), 'update');
      this.scheduleRestart();
      result.restartScheduled = true;
      return result;
    } finally {
      this.busy = false;
    }
  }

  /** 单步命令：指定 cwd、超时、try/catch，输出截断留痕。 */
  private async runStep(step: string, args: string[], timeoutSec: number, subdir?: string): Promise<StepResult> {
    const cwd = subdir ? resolve(this.root, subdir) : this.root;
    if (!existsSync(cwd)) {
      return { step, status: 'skipped', detail: `目录不存在：${cwd}`, seconds: 0 };
    }
    const t0 = Date.now();
    try {
      const cmd = step.startsWith('git ') ? 'git' : 'npm';
      const { stdout, stderr } = await execFileAsync(cmd, args, {
        cwd,
        timeout: timeoutSec * 1000,
        maxBuffer: 2 * 1024 * 1024,
        windowsHide: true,
      });
      const detail = (stdout + '\n' + stderr).trim().slice(-800) || 'ok';
      return { step, status: 'ok', detail, seconds: Math.round((Date.now() - t0) / 1000) };
    } catch (e: any) {
      const detail = String(e?.stderr || e?.message || e).slice(-800);
      this.logger.error(`更新步骤失败 ${step}: ${detail}`);
      return { step, status: 'failed', detail, seconds: Math.round((Date.now() - t0) / 1000) };
    }
  }

  /**
   * 延时重启：给 HTTP 响应留出返回时间（3s）。
   * 优先 pm2 reload（零停机），未装 pm2 则提示手动重启，不擅自 process.exit 截断响应。
   */
  private scheduleRestart() {
    setTimeout(() => {
      const name = 'home-service';
      execFileAsync('pm2', ['reload', name], { timeout: 15000, windowsHide: true })
        .then(() => this.logger.log(`pm2 reload ${name} 已触发`))
        .catch(async () => {
          // pm2 不可用：尝试 npm run start:prod 由进程管理器接管；再失败只留明确提示
          try {
            await execFileAsync('pm2', ['restart', name], { timeout: 15000, windowsHide: true });
            this.logger.log(`pm2 restart ${name} 已触发`);
          } catch {
            this.logger.warn('未检测到 pm2，请手动重启服务：pm2 restart home-service 或 npm run start:prod');
            this.heal.log('warning', '更新完成但未能自动重启，请手动重启服务', null, 'update').catch(() => undefined);
          }
        });
    }, 3000).unref();
  }

  /** 语义化版本比较：a>b 返回正数。 */
  private compareVersion(a: string, b: string): number {
    const pa = a.split('.').map((n) => parseInt(n, 10) || 0);
    const pb = b.split('.').map((n) => parseInt(n, 10) || 0);
    for (let i = 0; i < Math.max(pa.length, pb.length); i++) {
      const d = (pa[i] ?? 0) - (pb[i] ?? 0);
      if (d !== 0) return d;
    }
    return 0;
  }
}
