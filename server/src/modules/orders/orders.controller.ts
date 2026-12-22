import { Body, Controller, Get, Param, Post, Query, Req } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { Request } from 'express';
import { SettlementService } from '../settlement/settlement.service';
import { WorkersService } from '../workers/workers.service';
import { CheckInDto, CreateOrderDto, DecideDto, DirectDecisionDto, HallQuery } from './dto/order.dto';
import { OrdersService } from './orders.service';

interface AuthedRequest extends Request {
  user: { id: number };
}

@ApiTags('订单')
@Controller('orders')
export class OrdersController {
  constructor(
    private readonly orders: OrdersService,
    private readonly workers: WorkersService,
    private readonly settlements: SettlementService,
  ) {}

  @Post('retail')
  @ApiOperation({ summary: '路径A：标准商城下单' })
  createRetail(@Req() req: AuthedRequest, @Body() dto: CreateOrderDto) {
    return this.orders.createRetail(req.user.id, { ...dto, serviceAt: dto.serviceAt ? new Date(dto.serviceAt) : undefined });
  }

  @Post('lead')
  @ApiOperation({ summary: '路径B：发布个性化用工需求（线索撮合）' })
  publishLead(@Req() req: AuthedRequest, @Body() dto: CreateOrderDto) {
    return this.orders.publishLead(req.user.id, { ...dto, serviceAt: dto.serviceAt ? new Date(dto.serviceAt) : undefined });
  }

  @Get('hall')
  @ApiOperation({ summary: '师傅抢单大厅（按距离筛选，地址脱敏）' })
  async hall(@Req() req: AuthedRequest, @Query() q: HallQuery) {
    const worker = await this.workers.me(req.user.id);
    return this.orders.hall(worker.id, q.lat, q.lng, q.radius, q.skill);
  }

  @Get('mine')
  @ApiOperation({ summary: '我下的单' })
  mine(@Req() req: AuthedRequest) {
    return this.orders.listCustomer(req.user.id);
  }

  @Get('worker/mine')
  @ApiOperation({ summary: '我接的单' })
  workerMine(@Req() req: AuthedRequest) {
    return this.workers.me(req.user.id).then((w) => this.orders.listWorker(w.id));
  }

  @Get('direct/inbox')
  @ApiOperation({ summary: '师傅端：指定给我的待确认订单' })
  async directInbox(@Req() req: AuthedRequest) {
    const worker = await this.workers.me(req.user.id);
    return this.orders.directInbox(worker.id);
  }

  @Post('direct/:id/decision')
  @ApiOperation({ summary: '师傅确认/拒绝指定单' })
  async directDecision(@Req() req: AuthedRequest, @Param('id') id: number, @Body() dto: DirectDecisionDto) {
    const worker = await this.workers.me(req.user.id);
    return this.orders.directDecision(Number(id), worker.id, dto.action);
  }

  @Post(':id/decide')
  @ApiOperation({ summary: '用户决策：继续撮合 / 重新发布（不重新填）' })
  decide(@Req() req: AuthedRequest, @Param('id') id: number, @Body() dto: DecideDto) {
    return this.orders.decide(req.user.id, Number(id), dto.action);
  }

  @Get(':id/recommend')
  @ApiOperation({ summary: '智能匹配推荐（带推荐理由）' })
  recommend(@Param('id') id: number) {
    return this.orders.recommend(Number(id));
  }

  @Get(':id')
  @ApiOperation({ summary: '订单详情' })
  detail(@Param('id') id: number) {
    return this.orders.detail(Number(id));
  }

  @Post(':id/accept')
  @ApiOperation({ summary: '抢单（档期校验 + 防囤单）' })
  async accept(@Req() req: AuthedRequest, @Param('id') id: number) {
    const worker = await this.workers.me(req.user.id);
    return this.orders.accept(Number(id), worker.id);
  }

  @Post(':id/check-in')
  @ApiOperation({ summary: '上门签到（LBS 围栏强校验）' })
  async checkIn(@Req() req: AuthedRequest, @Param('id') id: number, @Body() dto: CheckInDto) {
    const worker = await this.workers.me(req.user.id);
    return this.orders.checkIn(Number(id), worker.id, dto.lat, dto.lng);
  }

  @Post(':id/start')
  @ApiOperation({ summary: '开始服务' })
  async start(@Req() req: AuthedRequest, @Param('id') id: number) {
    const worker = await this.workers.me(req.user.id);
    return this.orders.startService(Number(id), worker.id);
  }

  @Post(':id/complete')
  @ApiOperation({ summary: '用户验收完成' })
  async complete(@Req() req: AuthedRequest, @Param('id') id: number) {
    const order = await this.orders.complete(Number(id), req.user.id);
    // 幂等：师傅端完工已生成流水时直接复用，未生成则补建，避免验收后无人分账。
    await this.settlements.settleOrder(Number(id));
    return order;
  }
}
