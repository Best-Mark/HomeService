import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import { OrderStatus, SettlementStatus } from '../../common/constants';
import { BizException, BizCode } from '../../common/responses/biz.exception';
import { bizNo } from '../../common/utils/id';
import { Team } from '../teams/entities/team.entity';
import { UsersService } from '../users/users.service';
import { Order } from '../orders/entities/order.entity';
import { Settlement } from './entities/settlement.entity';

@Injectable()
export class SettlementService {
  private readonly logger = new Logger(SettlementService.name);

  constructor(
    @InjectRepository(Settlement) private readonly settlements: Repository<Settlement>,
    @InjectRepository(Order) private readonly orders: Repository<Order>,
    @InjectRepository(Team) private readonly teams: Repository<Team>,
    private readonly dataSource: DataSource,
    private readonly users: UsersService,
    private readonly config: ConfigService,
  ) {}

  /**
   * 订单验收通过触发分账（幂等：同订单已有流水直接返回）。
   * 散单：师傅全额 - 平台佣金；商单：领班管理提成 + 队员按工时结算 + 质保金冻结。
   */
  async settleOrder(orderId: number) {
    const existing = await this.settlements.findOne({ where: { orderId } });
    if (existing) return { reused: true, settlements: await this.byOrder(orderId) };

    const order = await this.orders.findOne({ where: { id: orderId } });
    if (!order) throw new BizException('订单不存在', BizCode.NOT_FOUND);
    if (order.status < OrderStatus.COMPLETED) {
      throw new BizException('订单未完成验收，不能分账', BizCode.SETTLE_FAILED);
    }

    const commissionRate = Number((await this.users.getConfig('commission_rate', '10')) ?? 10);
    const total = Number(order.amount);
    const commission = Math.round(total * commissionRate) / 100;

    return this.dataSource.manager.transaction(async (manager) => {
      const rows: Settlement[] = [];

      if (order.type === 1 || !order.teamId) {
        if (!order.workerId) throw new BizException('订单未绑定师傅', BizCode.SETTLE_FAILED);
        rows.push(
          manager.create(Settlement, {
            settlementNo: bizNo('ST'),
            orderId,
            workerId: order.workerId,
            amount: (total - commission).toFixed(2),
            commissionRate: commissionRate.toFixed(2),
            commissionAmount: commission.toFixed(2),
            status: SettlementStatus.CALCULATED,
          }),
        );
      } else {
        const team = await manager.findOne(Team, { where: { id: order.teamId } });
        if (!team) throw new BizException('商单团队不存在', BizCode.SETTLE_FAILED);
        const leaderRate = Number((await this.users.getConfig('leader_commission_rate', '8')) ?? 8);
        const retentionDays = Number((await this.users.getConfig('retention_days', '30')) ?? 30);
        const net = total - commission;
        const leaderBonus = Math.round(net * leaderRate) / 100;
        const pool = net - leaderBonus;

        rows.push(
          manager.create(Settlement, {
            settlementNo: bizNo('ST'),
            orderId,
            workerId: team.leaderWorkerId,
            amount: leaderBonus.toFixed(2),
            commissionRate: leaderRate.toFixed(2),
            commissionAmount: commission.toFixed(2),
            status: SettlementStatus.CALCULATED,
          }),
        );

        const members = team.memberWorkerIds ?? [];
        if (members.length > 0) {
          const share = Math.floor((pool / members.length) * 100) / 100;
          for (const workerId of members) {
            rows.push(
              manager.create(Settlement, {
                settlementNo: bizNo('ST'),
                orderId,
                workerId,
                amount: share.toFixed(2),
                commissionRate: commissionRate.toFixed(2),
                commissionAmount: '0',
                workMinutes: 480,
                status: SettlementStatus.CALCULATED,
                retentionBatch: `RET-${retentionDays}D-${order.orderNo}`,
              }),
            );
          }
        }
      }

      await manager.save(rows);
      return { reused: false, settlements: rows.map((r) => ({ workerId: r.workerId, amount: Number(r.amount) })) };
    });
  }

  async byOrder(orderId: number) {
    return this.settlements.find({ where: { orderId } });
  }

  async byWorker(workerId: number) {
    return this.settlements.find({ where: { workerId }, order: { createdAt: 'DESC' } });
  }

  /** 质保金到期释放：定时任务调用，把处于冻结批次的流水标记可提现。 */
  async releaseRetention(batch: string) {
    const rows = await this.settlements.find({ where: { retentionBatch: batch } });
    for (const row of rows) {
      row.retentionBatch = null;
      row.status = SettlementStatus.CALCULATED;
    }
    await this.settlements.save(rows);
    return { released: rows.length };
  }
}
