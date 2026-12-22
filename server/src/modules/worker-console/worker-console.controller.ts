import { Body, Controller, Get, Param, Post, Req, UseGuards } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import type { Request } from 'express';
import { OrderStatus, UserRole } from '../../common/constants';
import { Roles } from '../../common/decorators/roles.decorator';
import { RolesGuard } from '../../common/guards/roles.guard';
import { BizException, BizCode } from '../../common/responses/biz.exception';
import { OrdersService } from '../orders/orders.service';
import { SettlementService } from '../settlement/settlement.service';
import { WithdrawalsService } from '../withdrawals/withdrawals.service';
import { WorkerServicesService } from '../worker-services/worker-services.service';
import { WorkersService } from '../workers/workers.service';

interface AuthedRequest extends Request {
  user: { id: number; roles: UserRole[] };
}

@ApiTags('师傅独立工作台')
@Controller('worker-console')
@UseGuards(RolesGuard)
@Roles(UserRole.WORKER)
export class WorkerConsoleController {
  constructor(
    private readonly workers: WorkersService,
    private readonly orders: OrdersService,
    private readonly settlements: SettlementService,
    private readonly withdrawals: WithdrawalsService,
    private readonly services: WorkerServicesService,
  ) {}

  @Get('overview')
  @ApiOperation({ summary: '师傅端首页：档案 + 钱包 + 订单概览 + 常用操作' })
  async overview(@Req() req: AuthedRequest) {
    const worker = await this.workers.me(req.user.id);
    const [wallet, orders, services] = await Promise.all([
      this.withdrawals.wallet(req.user.id),
      this.orders.listWorker(worker.id),
      this.services.mine(req.user.id),
    ]);
    const counts = {
      ongoing: orders.filter((o) =>
        [OrderStatus.ACCEPTED, OrderStatus.CHECKED_IN, OrderStatus.IN_SERVICE].includes(o.status),
      ).length,
      toCheckIn: orders.filter((o) => o.status === OrderStatus.ACCEPTED).length,
      completed: orders.filter((o) => o.status === OrderStatus.COMPLETED || o.status === OrderStatus.RATED).length,
    };
    return {
      worker,
      wallet,
      counts,
      recentOrders: orders.slice(0, 5),
      serviceCount: services.length,
      onlineServiceCount: services.filter((s) => s.status === 1).length,
    };
  }

  @Get('orders')
  @ApiOperation({ summary: '我的订单（支持状态筛选）' })
  async listOrders(@Req() req: AuthedRequest) {
    const worker = await this.workers.me(req.user.id);
    return this.orders.listWorker(worker.id);
  }

  @Get('orders/:id')
  @ApiOperation({ summary: '订单详情（地址脱敏，不返回客户联系方式）' })
  async orderDetail(@Req() req: AuthedRequest, @Param('id') id: number) {
    const worker = await this.workers.me(req.user.id);
    const detail = await this.orders.detail(Number(id));
    if (detail.workerId !== worker.id) throw new BizException('不是你的订单', BizCode.FORBIDDEN);
    return { ...detail, address: maskAddress(detail.address) };
  }

  @Post('orders/:id/accept')
  @ApiOperation({ summary: '抢单' })
  async accept(@Req() req: AuthedRequest, @Param('id') id: number) {
    const worker = await this.workers.me(req.user.id);
    return this.orders.accept(Number(id), worker.id);
  }

  @Post('orders/:id/check-in')
  @ApiOperation({ summary: '上门签到' })
  async checkIn(@Req() req: AuthedRequest, @Param('id') id: number, @Body() dto: { lat: number; lng: number }) {
    const worker = await this.workers.me(req.user.id);
    return this.orders.checkIn(Number(id), worker.id, Number(dto.lat), Number(dto.lng));
  }

  @Post('orders/:id/start')
  @ApiOperation({ summary: '开始服务' })
  async start(@Req() req: AuthedRequest, @Param('id') id: number) {
    const worker = await this.workers.me(req.user.id);
    return this.orders.startService(Number(id), worker.id);
  }

  @Post('orders/:id/finish')
  @ApiOperation({ summary: '完成服务并触发结算' })
  async finish(@Req() req: AuthedRequest, @Param('id') id: number) {
    const worker = await this.workers.me(req.user.id);
    const order = await this.orders.finishByWorker(Number(id), worker.id);
    const settlement = await this.settlements.settleOrder(order.id);
    return { order, settlement };
  }
}

function maskAddress(address: unknown): string {
  const text = String(address || '');
  if (!text) return '服务地点已隐藏';
  if (text.length <= 8) return '服务地点已隐藏';
  return `${text.slice(0, 6)}…${text.slice(-4)}`;
}
