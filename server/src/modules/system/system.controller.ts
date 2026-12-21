import { Body, Controller, Get, Post, Req } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { Request } from 'express';
import { BizException, BizCode } from '../../common/responses/biz.exception';
import { SelfHealService } from './self-heal.service';
import { UpdateService } from './update.service';

interface AuthedRequest extends Request {
  user: { id: number; roles: string[] };
}

@ApiTags('系统运维')
@Controller('system')
export class SystemController {
  constructor(
    private readonly heal: SelfHealService,
    private readonly update: UpdateService,
    private readonly config: ConfigService,
  ) {}

  /** 自愈状态页首屏：最近一次自愈 + 最近事件日志。 */
  @Get('health')
  @ApiOperation({ summary: '自愈状态（最近自愈结果 + 系统日志）' })
  async health() {
    const [lastHeal, logs] = await Promise.all([this.heal.lastHeal(), this.heal.getLogs(30)]);
    return {
      lastHeal,
      logs,
      uptimeSeconds: Math.floor(process.uptime()),
      now: new Date().toISOString(),
    };
  }

  @Get('logs')
  @ApiOperation({ summary: '系统事件日志（heal/update/check/recover）' })
  logs(@Body() body?: { kind?: string; limit?: number }) {
    return this.heal.getLogs(body?.limit ?? 50, body?.kind);
  }

  /** 手动触发自愈：管理员可用，成对防重入在 SelfHealService 内。 */
  @Post('heal')
  @ApiOperation({ summary: '手动触发自愈' })
  async triggerHeal(@Req() req: AuthedRequest) {
    this.assertAdmin(req);
    return this.heal.heal('manual');
  }

  /** 更新状态：当前版本、开关、仓库、上次结果。 */
  @Get('update/status')
  @ApiOperation({ summary: '系统更新状态' })
  updateStatus() {
    return this.update.status();
  }

  /** 检查远端最新版本（GitHub releases，带超时）。 */
  @Post('update/check')
  @ApiOperation({ summary: '检查最新版本' })
  checkUpdate(@Req() req: AuthedRequest) {
    this.assertAdmin(req);
    return this.update.checkLatest();
  }

  /**
   * 执行更新：除管理员 JWT 外，额外校验 UPDATE_TOKEN。
   * 双重守卫防止误触发高危操作（token 未配置时拒绝执行）。
   */
  @Post('update/run')
  @ApiOperation({ summary: '执行系统更新（拉取→构建→重启）' })
  async runUpdate(@Req() req: AuthedRequest, @Body() body: { token?: string }) {
    this.assertAdmin(req);
    if (!this.update.enabled) {
      throw new BizException('系统更新未开启，请在 .env 设置 UPDATE_ENABLED=true', BizCode.FORBIDDEN);
    }
    const expected = this.config.get<string>('system.updateToken');
    if (!expected) {
      throw new BizException('服务端未配置 UPDATE_TOKEN，拒绝执行更新', BizCode.FORBIDDEN);
    }
    if (!body?.token || body.token !== expected) {
      throw new BizException('更新令牌错误', BizCode.FORBIDDEN);
    }
    return this.update.run();
  }

  private assertAdmin(req: AuthedRequest) {
    if (!req.user?.roles?.includes('admin')) {
      throw new BizException('仅平台运营可执行此操作', BizCode.FORBIDDEN);
    }
  }
}
