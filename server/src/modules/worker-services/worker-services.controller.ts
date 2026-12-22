import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Post,
  Query,
  Put,
  Req,
  UseGuards,
} from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import type { Request } from 'express';
import { UserRole } from '../../common/constants';
import { Public } from '../../common/decorators/public.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { RolesGuard } from '../../common/guards/roles.guard';
import { requestUrl } from '../../common/utils/origin';
import {
  CreateWorkerServiceDto,
  PublicWorkerServicesQueryDto,
  UpdateWorkerServiceDto,
  WorkerServiceStatusDto,
} from './dto/worker-service.dto';
import { WorkerServicesService } from './worker-services.service';

interface AuthedRequest extends Request {
  user: { id: number; roles: UserRole[] };
}

@ApiTags('师傅服务推广')
@Controller('worker-services')
@UseGuards(RolesGuard)
@Roles(UserRole.WORKER)
export class WorkerServicesController {
  constructor(private readonly services: WorkerServicesService) {}

  @Get('mine')
  @ApiOperation({ summary: '我的推广服务' })
  async mine(@Req() req: AuthedRequest) {
    const rows = await this.services.mine(req.user.id);
    return rows.map((row) => ({
      ...row,
      shareUrl: requestUrl(req, `/worker-service/${row.promoCode}`),
    }));
  }

  @Post()
  @ApiOperation({ summary: '发布推广服务' })
  create(@Req() req: AuthedRequest, @Body() dto: CreateWorkerServiceDto) {
    return this.services.create(req.user.id, dto);
  }

  @Put(':id')
  @ApiOperation({ summary: '编辑推广服务' })
  update(@Req() req: AuthedRequest, @Param('id') id: number, @Body() dto: UpdateWorkerServiceDto) {
    return this.services.update(req.user.id, Number(id), dto);
  }

  @Put(':id/status')
  @ApiOperation({ summary: '上架 / 下架' })
  setStatus(@Req() req: AuthedRequest, @Param('id') id: number, @Body() dto: WorkerServiceStatusDto) {
    return this.services.setStatus(req.user.id, Number(id), dto.status);
  }

  @Delete(':id')
  @ApiOperation({ summary: '删除推广服务' })
  remove(@Req() req: AuthedRequest, @Param('id') id: number) {
    return this.services.remove(req.user.id, Number(id));
  }

  @Public()
  @Get('public')
  @ApiOperation({ summary: 'C 端公开服务列表（可按服务类型筛选）' })
  publicList(@Query() query: PublicWorkerServicesQueryDto) {
    return this.services.publicList(query.serviceType, query.limit ?? 50);
  }

  @Public()
  @Get('public/:promoCode')
  @ApiOperation({ summary: '公开服务分享页数据' })
  detail(@Param('promoCode') promoCode: string) {
    return this.services.publicByCode(promoCode);
  }
}
