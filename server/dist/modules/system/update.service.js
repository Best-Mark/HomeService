"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var UpdateService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.UpdateService = void 0;
const common_1 = require("@nestjs/common");
const config_1 = require("@nestjs/config");
const node_child_process_1 = require("node:child_process");
const node_fs_1 = require("node:fs");
const node_path_1 = require("node:path");
const node_util_1 = require("node:util");
const self_heal_service_1 = require("./self-heal.service");
const execFileAsync = (0, node_util_1.promisify)(node_child_process_1.execFile);
let UpdateService = UpdateService_1 = class UpdateService {
    config;
    heal;
    logger = new common_1.Logger(UpdateService_1.name);
    busy = false;
    lastResult = null;
    constructor(config, heal) {
        this.config = config;
        this.heal = heal;
    }
    get enabled() {
        return this.config.get('system.updateEnabled') === true;
    }
    get root() {
        const configured = this.config.get('system.updateRoot');
        return (0, node_path_1.resolve)(configured || (0, node_path_1.resolve)(process.cwd(), '..'));
    }
    currentVersion() {
        const envVersion = this.config.get('system.version');
        if (envVersion && envVersion !== '0.1.0')
            return envVersion;
        try {
            const pkg = JSON.parse((0, node_fs_1.readFileSync)((0, node_path_1.resolve)(__dirname, '../../../package.json'), 'utf8'));
            return pkg.version ?? envVersion;
        }
        catch {
            return envVersion || 'unknown';
        }
    }
    status() {
        return {
            enabled: this.enabled,
            busy: this.busy,
            repo: this.config.get('system.repo') || '',
            branch: this.config.get('system.branch') || 'main',
            currentVersion: this.currentVersion(),
            root: this.root,
            lastResult: this.lastResult,
        };
    }
    async checkLatest() {
        const repo = this.config.get('system.repo');
        if (!repo) {
            return { hasUpdate: false, latest: null, url: null, note: '未配置 UPDATE_REPO，跳过远端检查' };
        }
        try {
            const res = await fetch(`https://api.github.com/repos/${repo}/releases/latest`, {
                headers: { 'User-Agent': 'home-service-updater', Accept: 'application/vnd.github+json' },
                signal: AbortSignal.timeout(8000),
            });
            if (!res.ok)
                throw new Error(`GitHub 返回 ${res.status}`);
            const data = await res.json();
            const latest = String(data.tag_name ?? '').replace(/^v/, '');
            const current = this.currentVersion();
            return {
                hasUpdate: !!latest && this.compareVersion(latest, current) > 0,
                latest: latest || null,
                url: data.html_url ?? null,
            };
        }
        catch (e) {
            const msg = `远端版本检查失败：${e.message}`;
            this.logger.warn(msg);
            await this.heal.log('warning', msg, null, 'check');
            return { hasUpdate: false, latest: null, url: null, note: msg };
        }
    }
    async run() {
        if (!this.enabled) {
            return { startedAt: new Date().toISOString(), status: 'failed', steps: [{ step: 'guard', status: 'failed', detail: '系统更新未开启（UPDATE_ENABLED=false）', seconds: 0 }], restartScheduled: false };
        }
        if (this.busy) {
            return { startedAt: new Date().toISOString(), status: 'failed', steps: [{ step: 'guard', status: 'skipped', detail: '已有更新任务在执行', seconds: 0 }], restartScheduled: false };
        }
        this.busy = true;
        const result = { startedAt: new Date().toISOString(), status: 'running', steps: [], restartScheduled: false };
        this.lastResult = result;
        await this.heal.log('running', '系统更新开始', this.root, 'update');
        try {
            const branch = this.config.get('system.branch') || 'main';
            result.steps.push(await this.runStep('git pull', ['pull', '--ff-only', 'origin', branch], 120));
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
        }
        finally {
            this.busy = false;
        }
    }
    async runStep(step, args, timeoutSec, subdir) {
        const cwd = subdir ? (0, node_path_1.resolve)(this.root, subdir) : this.root;
        if (!(0, node_fs_1.existsSync)(cwd)) {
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
        }
        catch (e) {
            const detail = String(e?.stderr || e?.message || e).slice(-800);
            this.logger.error(`更新步骤失败 ${step}: ${detail}`);
            return { step, status: 'failed', detail, seconds: Math.round((Date.now() - t0) / 1000) };
        }
    }
    scheduleRestart() {
        setTimeout(() => {
            const name = 'home-service';
            execFileAsync('pm2', ['reload', name], { timeout: 15000, windowsHide: true })
                .then(() => this.logger.log(`pm2 reload ${name} 已触发`))
                .catch(async () => {
                try {
                    await execFileAsync('pm2', ['restart', name], { timeout: 15000, windowsHide: true });
                    this.logger.log(`pm2 restart ${name} 已触发`);
                }
                catch {
                    this.logger.warn('未检测到 pm2，请手动重启服务：pm2 restart home-service 或 npm run start:prod');
                    this.heal.log('warning', '更新完成但未能自动重启，请手动重启服务', null, 'update').catch(() => undefined);
                }
            });
        }, 3000).unref();
    }
    compareVersion(a, b) {
        const pa = a.split('.').map((n) => parseInt(n, 10) || 0);
        const pb = b.split('.').map((n) => parseInt(n, 10) || 0);
        for (let i = 0; i < Math.max(pa.length, pb.length); i++) {
            const d = (pa[i] ?? 0) - (pb[i] ?? 0);
            if (d !== 0)
                return d;
        }
        return 0;
    }
};
exports.UpdateService = UpdateService;
exports.UpdateService = UpdateService = UpdateService_1 = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [config_1.ConfigService,
        self_heal_service_1.SelfHealService])
], UpdateService);
//# sourceMappingURL=update.service.js.map