import { Body, Controller, Get, Param, Put, Req } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { Request } from 'express';
import { BizCode, BizException } from '../../common/responses/biz.exception';
import { Public } from '../../common/decorators/public.decorator';
import { UpdateSiteDto } from './dto/site.dto';
import { SiteService } from './site.service';

interface AuthedRequest extends Request {
  user: { id: number; roles: string[] };
}

@ApiTags('网站管理')
@Controller()
export class SiteController {
  constructor(private readonly site: SiteService) {}

  /** 匿名站点配置（SEO/首屏）：仅白名单键可读，无需登录（全局 JwtAuthGuard 放行） */
  @Public()
  @Get('public/config/:key')
  @ApiOperation({ summary: '公开站点配置（匿名可读，白名单）' })
  publicConfig(@Param('key') key: string) {
    return this.site.publicConfig(key);
  }

  @Get('system/site')
  @ApiOperation({ summary: '读取网站管理配置（管理员）' })
  get() {
    return this.site.get();
  }

  @Put('system/site')
  @ApiOperation({ summary: '保存网站管理配置并立即重烘 SEO（管理员）' })
  async save(@Req() req: AuthedRequest, @Body() dto: UpdateSiteDto) {
    if (!req.user?.roles?.includes('admin')) {
      throw new BizException('仅平台运营可执行此操作', BizCode.FORBIDDEN);
    }
    return this.site.save(dto);
  }
}
