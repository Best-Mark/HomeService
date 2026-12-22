import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import { MoreThanOrEqual, Repository } from 'typeorm';
import {
  OrderStatus,
  SettlementStatus,
  WithdrawalStatus,
  WithdrawalTarget,
} from '../../common/constants';
import { BizException, BizCode } from '../../common/responses/biz.exception';
import { bizNo } from '../../common/utils/id';
import { decryptSecret, encryptSecret, maskAccount } from '../../common/utils/secret';
import { Order } from '../orders/entities/order.entity';
import { Settlement } from '../settlement/entities/settlement.entity';
import { UsersService } from '../users/users.service';
import { WorkersService } from '../workers/workers.service';
import { BindWithdrawalAccountDto, ApplyWithdrawalDto } from './dto/withdrawal.dto';
import { WithdrawalAccount } from './entities/withdrawal-account.entity';
import { Withdrawal } from './entities/withdrawal.entity';

@Injectable()
export class WithdrawalsService {
  constructor(
    @InjectRepository(Withdrawal) private readonly withdrawals: Repository<Withdrawal>,
    @InjectRepository(WithdrawalAccount) private readonly accounts: Repository<WithdrawalAccount>,
    @InjectRepository(Settlement) private readonly settlements: Repository<Settlement>,
    @InjectRepository(Order) private readonly orders: Repository<Order>,
    private readonly workers: WorkersService,
    private readonly users: UsersService,
    private readonly config: ConfigService,
  ) {}

  /** 可提现 = 已结算流水 - 待审核/已打款提现；驳回自动释放额度。 */
  async wallet(userId: number) {
    const worker = await this.workers.me(userId);
    const rows = await this.settlements.find({ where: { workerId: worker.id } });
    // 只有“已结算/已打款”且未处于质保金冻结批次的流水才计入可提现。
    const earned = rows
      .filter(
        (row) =>
          [SettlementStatus.CALCULATED, SettlementStatus.PAID].includes(row.status) && !row.retentionBatch,
      )
      .reduce((sum, row) => sum + Number(row.amount), 0);
    const unsettledSettlements = rows
      .filter(
        (row) =>
          ![SettlementStatus.CALCULATED, SettlementStatus.PAID].includes(row.status) || Boolean(row.retentionBatch),
      )
      .reduce((sum, row) => sum + Number(row.amount), 0);
    // 师傅完工后尚未验收的订单没有结算流水，但收入已可预期：计入待结算展示，不计入可提现。
    const settledOrderIds = new Set(rows.map((row) => row.orderId));
    const pendingOrders = await this.orders.find({
      where: { workerId: worker.id, status: OrderStatus.PENDING_ACCEPTANCE },
    });
    const pendingAcceptance = pendingOrders
      .filter((order) => !settledOrderIds.has(order.id))
      .reduce((sum, order) => sum + Number(order.amount), 0);
    const unsettled = unsettledSettlements + pendingAcceptance;

    const history = await this.withdrawals.find({ where: { workerId: worker.id } });
    const paid = history
      .filter((row) => [WithdrawalStatus.PENDING, WithdrawalStatus.PAID].includes(row.status))
      .reduce((sum, row) => sum + Number(row.amount), 0);
    const pending = history
      .filter((row) => row.status === WithdrawalStatus.PENDING)
      .reduce((sum, row) => sum + Number(row.amount), 0);

    const minAmount = Number((await this.users.getConfig('withdraw_min_amount', '10')) ?? 10);
    const dailyLimit = Number((await this.users.getConfig('withdraw_daily_limit', '3')) ?? 3);
    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);
    const todayUsed = history.filter((row) => row.requestedAt >= todayStart).length;

    return {
      earned: earned.toFixed(2),
      unsettled: unsettled.toFixed(2),
      pendingAcceptance: pendingAcceptance.toFixed(2),
      withdrawn: paid.toFixed(2),
      available: Math.max(0, earned - paid).toFixed(2),
      pending: pending.toFixed(2),
      settlementCount: rows.length,
      minAmount,
      dailyLimit,
      todayUsed,
    };
  }

  async account(userId: number) {
    const worker = await this.workers.me(userId);
    const rows = await this.accounts.find({ where: { workerId: worker.id } });
    return rows.map((row) => ({
      target: row.type,
      accountName: row.accountName,
      bankName: row.bankName,
      account: this.detailOf(row),
    }));
  }

  async bindAccount(userId: number, dto: BindWithdrawalAccountDto) {
    const worker = await this.workers.me(userId);
    if (dto.target === WithdrawalTarget.BANK && !dto.bankName) {
      throw new BizException('银行卡需填写开户行', BizCode.FORBIDDEN);
    }
    const secret = this.config.get<string>('auth.jwtSecret') || '';
    const encrypted = encryptSecret(dto.account.trim(), secret);
    let row = await this.accounts.findOne({ where: { workerId: worker.id, type: dto.target } });
    if (row) {
      row.accountEncrypted = encrypted;
      row.accountName = dto.accountName.trim();
      row.bankName = dto.bankName?.trim() || null;
    } else {
      row = this.accounts.create({
        workerId: worker.id,
        type: dto.target,
        accountEncrypted: encrypted,
        accountName: dto.accountName.trim(),
        bankName: dto.bankName?.trim() || null,
      });
    }
    await this.accounts.save(row);
    return {
      target: row.type,
      account: this.detailOf(row),
      accountName: row.accountName,
      bankName: row.bankName,
    };
  }

  async apply(userId: number, dto: ApplyWithdrawalDto) {
    const worker = await this.workers.me(userId);
    const wallet = await this.wallet(userId);
    const amount = Number(dto.amount);

    if (amount < wallet.minAmount) {
      throw new BizException(`单笔最低提现 ${wallet.minAmount} 元`, BizCode.FORBIDDEN);
    }
    if (amount > Number(wallet.available)) {
      const hint = Number(wallet.unsettled) > 0 ? `，未结算 ¥${wallet.unsettled} 暂不可提现` : '';
      throw new BizException(`可提现余额不足${hint}`, BizCode.INSUFFICIENT_BALANCE);
    }
    if (wallet.todayUsed >= wallet.dailyLimit) {
      throw new BizException(`今日提现次数已达上限 ${wallet.dailyLimit} 次`, BizCode.FORBIDDEN);
    }

    const account = await this.accounts.findOne({
      where: { workerId: worker.id, type: dto.target },
    });
    if (!account) throw new BizException('请先绑定该收款账户', BizCode.NOT_FOUND);

    const row = this.withdrawals.create({
      withdrawalNo: bizNo('WD'),
      workerId: worker.id,
      amount: amount.toFixed(2),
      fee: '0.00',
      status: WithdrawalStatus.PENDING,
      target: dto.target,
      accountSnapshot: this.detailOf(account),
      accountName: account.accountName,
      remark: dto.remark?.trim() || null,
      paidAt: null,
    });
    await this.withdrawals.save(row);
    return this.serialize(row);
  }

  async mine(userId: number) {
    const worker = await this.workers.me(userId);
    const rows = await this.withdrawals.find({
      where: { workerId: worker.id },
      order: { requestedAt: 'DESC' },
    });
    return rows.map((row) => this.serialize(row));
  }

  async cancel(userId: number, id: number) {
    const worker = await this.workers.me(userId);
    const row = await this.withdrawals.findOne({ where: { id } });
    if (!row || row.workerId !== worker.id) throw new BizException('提现记录不存在', BizCode.NOT_FOUND);
    if (row.status !== WithdrawalStatus.PENDING) throw new BizException('该申请已进入处理流程', BizCode.ORDER_STATE);
    row.status = WithdrawalStatus.REJECTED;
    row.remark = '师傅主动取消';
    await this.withdrawals.save(row);
    return this.serialize(row);
  }

  /** 后台列表：只回掩码，完整账户仅在详情按管理员权限下发。 */
  async adminList(status?: WithdrawalStatus) {
    const rows = await this.withdrawals.find({
      where: status === undefined ? {} : { status },
      order: { requestedAt: 'DESC' },
      take: 200,
    });
    return rows.map((row) => this.serialize(row));
  }

  async adminDetail(id: number) {
    const row = await this.withdrawals.findOne({ where: { id } });
    if (!row) throw new BizException('提现记录不存在', BizCode.NOT_FOUND);
    const account = await this.accounts.findOne({
      where: { workerId: row.workerId, type: row.target },
    });
    const secret = this.config.get<string>('auth.jwtSecret') || '';
    return {
      ...this.serialize(row),
      fullAccount: account ? decryptSecret(account.accountEncrypted, secret) : '',
      bankName: account?.bankName ?? null,
    };
  }

  async decide(id: number, status: WithdrawalStatus, remark?: string) {
    const row = await this.withdrawals.findOne({ where: { id } });
    if (!row) throw new BizException('提现记录不存在', BizCode.NOT_FOUND);
    if (row.status !== WithdrawalStatus.PENDING) throw new BizException('该申请已处理', BizCode.ORDER_STATE);
    row.status = status;
    row.remark = remark?.trim() || null;
    if (status === WithdrawalStatus.PAID) row.paidAt = new Date();
    await this.withdrawals.save(row);
    return this.serialize(row);
  }

  private detailOf(account: WithdrawalAccount) {
    const secret = this.config.get<string>('auth.jwtSecret') || '';
    return maskAccount(decryptSecret(account.accountEncrypted, secret));
  }

  private serialize(row: Withdrawal) {
    return {
      id: row.id,
      withdrawalNo: row.withdrawalNo,
      amount: Number(row.amount),
      fee: Number(row.fee),
      status: row.status,
      target: row.target,
      account: row.accountSnapshot,
      accountName: row.accountName,
      remark: row.remark,
      requestedAt: row.requestedAt,
      paidAt: row.paidAt,
      updatedAt: row.updatedAt,
    };
  }
}
