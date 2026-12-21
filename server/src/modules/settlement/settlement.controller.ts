import { Body, Controller, Get, Param, Post, Req } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { Request } from 'express';
import { WorkersService } from '../workers/workers.service';
import { SettlementService } from './settlement.service';

interface AuthedRequest extends Request {
  user: { id: number };
}

@ApiTags('资金结算')
@Controller('settlements')
export class SettlementController {
  constructor(
    private readonly settlements: SettlementService,
    private readonly workers: WorkersService,
  ) {}

  @Post('order/:id')
  @ApiOperation({ summary: '订单验收后触发分账（幂等）' })
  settle(@Param('id') id: number) {
    return this.settlements.settleOrder(Number(id));
  }

  @Get('order/:id')
  @ApiOperation({ summary: '订单分账明细' })
  byOrder(@Param('id') id: number) {
    return this.settlements.byOrder(Number(id));
  }

  @Get('mine')
  @ApiOperation({ summary: '我的收入明细' })
  async mine(@Req() req: AuthedRequest) {
    const worker = await this.workers.me(req.user.id);
    return this.settlements.byWorker(worker.id);
  }

  @Post('release-retention')
  @ApiOperation({ summary: '释放冻结质保金（运营/定时任务）' })
  release(@Body() dto: { batch: string }) {
    return this.settlements.releaseRetention(dto.batch);
  }
}
