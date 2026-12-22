import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, IsNull, LessThan, Repository } from 'typeorm';
import { AssignMode, DirectState, OrderStatus, OrderType, PaymentStatus } from '../../common/constants';
import { BizException, BizCode } from '../../common/responses/biz.exception';
import { bizNo } from '../../common/utils/id';
import { geoHash, haversine } from '../lbs/utils/geo';
import { LbsService } from '../lbs/lbs.service';
import { PaymentService } from '../payment/payment.service';
import { UsersService } from '../users/users.service';
import { WorkersService } from '../workers/workers.service';
import { Order } from './entities/order.entity';

export interface CreateRetailInput {
  serviceType: string;
  description?: string;
  amount: number;
  serviceAt?: Date;
  durationHours?: number;
  address?: string;
  latitude?: number;
  longitude?: number;
  matchRadius?: number;
  validHours?: number;
  attachments?: string[];
  preferredWorkerId?: number;
}

@Injectable()
export class OrdersService {
  constructor(
    @InjectRepository(Order) private readonly orders: Repository<Order>,
    private readonly lbs: LbsService,
    private readonly users: UsersService,
    private readonly workers: WorkersService,
    private readonly payments: PaymentService,
  ) {}

  /** 后台可配置的超时小时数：脏值/缺失回落默认，绝不写死在逻辑里。 */
  private async configHours(key: string, fallback: number) {
    const raw = Number((await this.users.getConfig(key, String(fallback))) ?? fallback);
    return Number.isFinite(raw) && raw > 0 ? raw : fallback;
  }

  /** 有效期唯一计算入口：配置缺失/脏值回落 72h，用户选择限制 1-720h。 */
  private async resolveExpiry(validHours?: number) {
    const configured = Number((await this.users.getConfig('lead_ttl_hours', '72')) ?? 72);
    const fallback = Number.isFinite(configured) && configured > 0 ? configured : 72;
    const chosen = Number(validHours ?? fallback);
    const hours = Number.isFinite(chosen) && chosen > 0 ? Math.min(Math.max(Math.floor(chosen), 1), 720) : fallback;
    return new Date(Date.now() + hours * 60 * 60 * 1000);
  }

  /** 路径A：标准商城直接下单，资金托管待支付。 */
  async createRetail(customerId: number, dto: CreateRetailInput) {
    const serviceType = await this.users.assertServiceType(dto.serviceType);
    const order = this.orders.create({
      orderNo: bizNo('HS'),
      type: OrderType.RETAIL,
      customerId,
      serviceType,
      description: dto.description ?? null,
      amount: dto.amount.toFixed(2),
      status: OrderStatus.PENDING_PAYMENT,
      paymentStatus: PaymentStatus.PENDING,
      serviceAt: dto.serviceAt ?? null,
      durationHours: dto.durationHours ?? null,
      address: dto.address ?? null,
      latitude: dto.latitude ?? null,
      longitude: dto.longitude ?? null,
      matchRadius: dto.matchRadius ?? 5000,
      expiresAt: await this.resolveExpiry(dto.validHours),
      attachments: dto.attachments ?? null,
    });
    await this.orders.save(order);
    return this.serialize(order);
  }

  /** 路径B：结构化发布需求，进入匹配中；带 preferredWorkerId 则走指定单，不进抢单大厅。 */
  async publishLead(customerId: number, dto: CreateRetailInput) {
    const serviceType = await this.users.assertServiceType(dto.serviceType);
    const preferred = dto.preferredWorkerId ? await this.workers.findById(dto.preferredWorkerId) : null;
    // 指定师傅必须具有对应技能；证书授权由 workers.findById 的档案技能为准。
    if (preferred && !(preferred.skills ?? []).includes(serviceType)) {
      throw new BizException('该师傅未开通此服务工种，请改选其他师傅', BizCode.FORBIDDEN);
    }
    const now = Date.now();
    const confirmHours = await this.configHours('direct_confirm_hours', 2);
    const order = this.orders.create({
      orderNo: bizNo('LD'),
      type: OrderType.RETAIL,
      customerId,
      serviceType,
      description: dto.description ?? null,
      amount: dto.amount.toFixed(2),
      status: OrderStatus.MATCHING,
      paymentStatus: PaymentStatus.PENDING,
      serviceAt: dto.serviceAt ?? null,
      durationHours: dto.durationHours ?? null,
      address: dto.address ?? null,
      latitude: dto.latitude ?? null,
      longitude: dto.longitude ?? null,
      matchRadius: dto.matchRadius ?? 5000,
      expiresAt: await this.resolveExpiry(dto.validHours),
      attachments: dto.attachments ?? null,
      assignMode: preferred ? AssignMode.DIRECT : AssignMode.GRAB,
      preferredWorkerId: preferred?.id ?? null,
      directState: preferred ? DirectState.PENDING_CONFIRM : DirectState.NONE,
      directConfirmDeadline: preferred ? new Date(now + confirmHours * 60 * 60 * 1000) : null,
    });
    await this.orders.save(order);
    return this.serialize(order);
  }

  /** 抢单大厅：只看有效期内待接单线索，隐藏门牌号/电话（隐私保护），前端展示距离与智能标签。 */
  async hall(workerId: number, lat: number, lng: number, radiusMeters = 5000, skill?: string) {
    const qb = this.orders
      .createQueryBuilder('o')
      .where('o.status IN (:...statuses)', {
        statuses: [OrderStatus.PAID, OrderStatus.MATCHING],
      })
      .andWhere('o.workerId IS NULL')
      .andWhere('(o.assignMode IS NULL OR o.assignMode = :grab)', { grab: AssignMode.GRAB })
      .andWhere('o.expiresAt > :now', { now: new Date() });

    if (skill) qb.andWhere('o.serviceType = :skill', { skill });

    const orders = await qb.orderBy('o.createdAt', 'DESC').limit(100).getMany();
    return orders
      .map((o) => {
        let meters = Number.MAX_SAFE_INTEGER;
        if (o.latitude !== null && o.longitude !== null) {
          meters = Math.round(haversine(lat, lng, o.latitude, o.longitude));
        }
        return {
          id: o.id,
          orderNo: o.orderNo,
          serviceType: o.serviceType,
          summary: (o.description ?? '').slice(0, 60),
          amount: Number(o.amount),
          serviceAt: o.serviceAt,
          address: o.address ? o.address.slice(0, 12) + '…' : null, // 门牌号脱敏，抢单后才解锁
          meters,
          distanceText: this.lbs.distance({ lat, lng }, { lat: o.latitude ?? lat, lng: o.longitude ?? lng }).text,
          tags: [
            ...(meters <= 1000 ? ['距离很近'] : []),
            ...(skill && o.serviceType === skill ? ['技能高度匹配'] : []),
          ],
        };
      })
      .filter((o) => o.meters <= radiusMeters)
      .sort((a, b) => a.meters - b.meters);
  }

  /** 智能推荐：硬性过滤（资质/档期/围栏）+ 加权排序 + 推荐理由。 */
  async recommend(orderId: number) {
    const order = await this.orders.findOne({ where: { id: orderId } });
    if (!order) throw new BizException('订单不存在', BizCode.NOT_FOUND);
    if (!order.latitude || !order.longitude) {
      throw new BizException('订单缺少服务地址坐标，请先完成地图定位', BizCode.OUT_OF_RANGE);
    }

    const configured = await this.users.getConfig('lbs_default_radius_m', '5000');
    const radius = Number(order.matchRadius ?? configured ?? 5000);
    const nearby = await this.workers.findNearby(
      order.latitude,
      order.longitude,
      radius,
      order.serviceType,
    );

    return nearby
      .map((w) => {
        const skillScore = (w.skills ?? []).includes(order.serviceType) ? 40 : 10;
        const distanceScore = Math.max(0, 30 - (w.meters / 1000) * 3);
        const ratingScore = Math.min(30, w.rating * 6);
        return {
          workerId: w.id,
          name: w.name,
          rating: w.rating,
          distanceText: w.distanceText,
          score: Math.round(skillScore + distanceScore + ratingScore),
          reasons: [
            ...(skillScore === 40 ? ['技能高度匹配'] : []),
            ...(w.meters <= 1000 ? ['距离很近'] : []),
            ...(w.rating >= 4.8 ? ['历史评分高'] : []),
          ],
        };
      })
      .sort((a, b) => b.score - a.score)
      .slice(0, 10);
  }

  /** 师傅端：指定给我的待确认订单（不进抢单大厅，只有我用得上）。 */
  async directInbox(workerId: number) {
    return this.orders.find({
      where: {
        preferredWorkerId: workerId,
        directState: DirectState.PENDING_CONFIRM,
      },
      order: { createdAt: 'DESC' },
      take: 50,
    });
  }

  /** 师傅确认/拒绝指定单：确认走档期校验与防囤单；拒绝转用户决策（继续撮合/重新发/超时退款）。 */
  async directDecision(orderId: number, workerId: number, action: 'confirm' | 'reject') {
    const maxConcurrent = Number((await this.users.getConfig('max_concurrent_orders', '5')) ?? 5);
    return this.orders.manager.transaction(async (manager) => {
      const order = await manager.findOne(Order, { where: { id: orderId } });
      if (!order) throw new BizException('订单不存在', BizCode.NOT_FOUND);
      if (order.preferredWorkerId !== workerId) throw new BizException('不是指定给你的订单', BizCode.FORBIDDEN);
      if (order.directState !== DirectState.PENDING_CONFIRM) {
        throw new BizException('该指定单已处理，请勿重复操作', BizCode.ORDER_STATE);
      }
      if (order.expiresAt && new Date(order.expiresAt).getTime() <= Date.now()) {
        throw new BizException('需求已过期，无法处理', BizCode.ORDER_STATE);
      }

      if (action === 'reject') {
        const hours = await this.configHours('direct_decision_hours', 2);
        order.directState = DirectState.AWAITING_DECISION;
        order.decisionDeadline = new Date(Date.now() + hours * 60 * 60 * 1000);
        order.directConfirmDeadline = null;
        await manager.save(order);
        return this.serialize(order);
      }

      if (order.serviceAt) {
        const conflict = await manager
          .createQueryBuilder(Order, 'o')
          .where('o.workerId = :workerId', { workerId })
          .andWhere('o.serviceAt = :serviceAt', { serviceAt: order.serviceAt })
          .andWhere('o.status IN (:...statuses)', {
            statuses: [OrderStatus.ACCEPTED, OrderStatus.CHECKED_IN, OrderStatus.IN_SERVICE],
          })
          .getOne();
        if (conflict) throw new BizException('该时段已有订单，存在档期冲突', BizCode.ORDER_CONFLICT);
      }
      const ongoing = await manager
        .createQueryBuilder(Order, 'o')
        .where('o.workerId = :workerId', { workerId })
        .andWhere('o.status IN (:...statuses)', {
          statuses: [OrderStatus.ACCEPTED, OrderStatus.CHECKED_IN, OrderStatus.IN_SERVICE],
        })
        .getCount();
      if (ongoing >= maxConcurrent) {
        throw new BizException(`进行中订单已达上限 ${maxConcurrent} 单，请先完成已有订单`, BizCode.GRAB_FAILED);
      }

      order.workerId = workerId;
      order.status = OrderStatus.ACCEPTED;
      order.acceptedAt = new Date();
      order.directState = DirectState.CONFIRMED;
      order.directConfirmDeadline = null;
      order.decisionDeadline = null;
      await manager.save(order);
      return this.serialize(order);
    });
  }

  /** 用户决策：继续撮合（回抢单池，重置有效期）/ 重新发布（复制原需求建新单，原单关闭退款）。 */
  async decide(customerId: number, orderId: number, action: 'rematch' | 'republish') {
    return this.orders.manager.transaction(async (manager) => {
      const order = await manager.findOne(Order, { where: { id: orderId } });
      if (!order) throw new BizException('订单不存在', BizCode.NOT_FOUND);
      if (order.customerId !== customerId) throw new BizException('不是你的订单', BizCode.FORBIDDEN);
      if (order.directState !== DirectState.AWAITING_DECISION) {
        throw new BizException('当前订单无需决策', BizCode.ORDER_STATE);
      }

      if (action === 'rematch') {
        order.assignMode = AssignMode.GRAB;
        order.preferredWorkerId = null;
        order.directState = DirectState.NONE;
        order.decisionDeadline = null;
        order.directConfirmDeadline = null;
        order.status = OrderStatus.MATCHING;
        order.expiresAt = await this.resolveExpiry();
        await manager.save(order);
        return { action: 'rematch', order: this.serialize(order) };
      }

      // 重新发布：字段全量复制，用户不用重填；资金不重复扣——新单继承支付状态。
      const fresh = this.orders.create({
        orderNo: bizNo('LD'),
        type: order.type,
        customerId: order.customerId,
        serviceType: order.serviceType,
        description: order.description,
        amount: order.amount,
        status: OrderStatus.MATCHING,
        paymentStatus: order.paymentStatus,
        serviceAt: order.serviceAt,
        durationHours: order.durationHours,
        address: order.address,
        latitude: order.latitude,
        longitude: order.longitude,
        matchRadius: order.matchRadius,
        expiresAt: await this.resolveExpiry(),
        attachments: order.attachments,
        assignMode: AssignMode.GRAB,
        preferredWorkerId: null,
        directState: DirectState.NONE,
      });
      await manager.save(fresh);
      order.status = OrderStatus.CANCELLED;
      order.directState = DirectState.NONE;
      order.decisionDeadline = null;
      await manager.save(order);
      // 原单未结算且已托管才需要退款登记（占位网关不重复扣款）。
      if (order.paymentStatus === PaymentStatus.ESCROWED) {
        await this.payments.refund(order.orderNo, Number(order.amount), 'redecision_republish');
        order.paymentStatus = PaymentStatus.REFUNDED;
        await manager.save(order);
      }
      return { action: 'republish', order: this.serialize(fresh), fromOrderNo: order.orderNo };
    });
  }

  /**
   * 超时扫描（自愈任务调用）：
   *  1. 指定确认超时 → 转用户决策（决策截止时间从配置读）。
   *  2. 用户决策超时（都不选）→ 中断需求 + 退款登记。
   */
  async expireDirectOrders(): Promise<Array<{ orderId: number; action: string; ok: boolean; message?: string }>> {
    const results: Array<{ orderId: number; action: string; ok: boolean; message?: string }> = [];
    const now = new Date();

    const pending = await this.orders.find({
      where: { directState: DirectState.PENDING_CONFIRM, directConfirmDeadline: LessThan(now) },
      take: 200,
    });
    const decisionHours = await this.configHours('direct_decision_hours', 2);
    for (const order of pending) {
      try {
        if (!order.directConfirmDeadline || new Date(order.directConfirmDeadline).getTime() > Date.now()) continue;
        order.directState = DirectState.AWAITING_DECISION;
        order.decisionDeadline = new Date(Date.now() + decisionHours * 60 * 60 * 1000);
        order.directConfirmDeadline = null;
        await this.orders.save(order);
        results.push({ orderId: order.id, action: 'confirm_timeout_to_decision', ok: true });
      } catch (e) {
        results.push({ orderId: order.id, action: 'confirm_timeout_to_decision', ok: false, message: (e as Error).message });
      }
    }

    const awaiting = await this.orders.find({
      where: { directState: DirectState.AWAITING_DECISION, decisionDeadline: LessThan(now) },
      take: 200,
    });
    for (const order of awaiting) {
      try {
        if (!order.decisionDeadline || new Date(order.decisionDeadline).getTime() > Date.now()) continue;
        order.status = OrderStatus.CANCELLED;
        order.directState = DirectState.NONE;
        order.decisionDeadline = null;
        if (order.paymentStatus === PaymentStatus.ESCROWED) {
          await this.payments.refund(order.orderNo, Number(order.amount), 'direct_decision_timeout');
          order.paymentStatus = PaymentStatus.REFUNDED;
        }
        await this.orders.save(order);
        results.push({ orderId: order.id, action: 'decision_timeout_refund', ok: true });
      } catch (e) {
        results.push({ orderId: order.id, action: 'decision_timeout_refund', ok: false, message: (e as Error).message });
      }
    }
    return results;
  }

  /** 抢单：前端防抖 + 后端档期校验 + 防囤单 + 事务保证不超卖。 */
  async accept(orderId: number, workerId: number) {
    const maxConcurrent = Number(
      (await this.users.getConfig('max_concurrent_orders', '5')) ?? 5,
    );
    return this.orders.manager.transaction(async (manager) => {
      const order = await manager.findOne(Order, { where: { id: orderId } });
      if (!order) throw new BizException('订单不存在', BizCode.NOT_FOUND);
      if (order.workerId) throw new BizException('手慢了，该订单已被其他师傅接走', BizCode.GRAB_FAILED);
      if (![OrderStatus.PAID, OrderStatus.MATCHING].includes(order.status)) {
        throw new BizException('订单当前状态不可接单', BizCode.ORDER_STATE);
      }
      if (order.expiresAt && new Date(order.expiresAt).getTime() <= Date.now()) {
        throw new BizException('需求已过期下架，无法抢单', BizCode.ORDER_STATE);
      }

      if (order.serviceAt) {
        const conflict = await manager
          .createQueryBuilder(Order, 'o')
          .where('o.workerId = :workerId', { workerId })
          .andWhere('o.serviceAt = :serviceAt', { serviceAt: order.serviceAt })
          .andWhere('o.status IN (:...statuses)', {
            statuses: [OrderStatus.ACCEPTED, OrderStatus.CHECKED_IN, OrderStatus.IN_SERVICE],
          })
          .getOne();
        if (conflict) throw new BizException('该时段已有订单，存在档期冲突', BizCode.ORDER_CONFLICT);
      }

      const ongoing = await manager
        .createQueryBuilder(Order, 'o')
        .where('o.workerId = :workerId', { workerId })
        .andWhere('o.status IN (:...statuses)', {
          statuses: [OrderStatus.ACCEPTED, OrderStatus.CHECKED_IN, OrderStatus.IN_SERVICE],
        })
        .getCount();
      if (ongoing >= maxConcurrent) {
        throw new BizException(`进行中订单已达上限 ${maxConcurrent} 单，请先完成已有订单`, BizCode.GRAB_FAILED);
      }

      order.workerId = workerId;
      order.status = OrderStatus.ACCEPTED;
      order.acceptedAt = new Date();
      await manager.save(order);
      return this.serialize(order);
    });
  }

  /** 上门签到：LBS 强校验，围栏半径从 DB 配置读取。 */
  async checkIn(orderId: number, workerId: number, lat: number, lng: number) {
    const order = await this.orders.findOne({ where: { id: orderId } });
    if (!order) throw new BizException('订单不存在', BizCode.NOT_FOUND);
    if (order.workerId !== workerId) throw new BizException('不是你的订单', BizCode.FORBIDDEN);
    if (order.status !== OrderStatus.ACCEPTED) {
      throw new BizException('当前状态不能签到', BizCode.ORDER_STATE);
    }
    if (order.latitude === null || order.longitude === null) {
      throw new BizException('订单缺少服务地址坐标', BizCode.OUT_OF_RANGE);
    }
    const fence = await this.lbs.checkFence(
      { lat, lng },
      { lat: order.latitude, lng: order.longitude },
    );
    order.status = OrderStatus.CHECKED_IN;
    order.checkedInAt = new Date();
    await this.orders.save(order);
    return { ...fence, status: order.status };
  }

  async startService(orderId: number, workerId: number) {
    const order = await this.orders.findOne({ where: { id: orderId } });
    if (!order || order.workerId !== workerId) throw new BizException('订单不存在', BizCode.FORBIDDEN);
    if (order.status !== OrderStatus.CHECKED_IN) {
      throw new BizException('请先上门签到再开始服务', BizCode.ORDER_STATE);
    }
    order.status = OrderStatus.IN_SERVICE;
    order.startedAt = new Date();
    await this.orders.save(order);
    return this.serialize(order);
  }

  /** 师傅端点「完成服务」：只进入待验收，收入待客户确认或超时自动确认后才结算。 */
  async finishByWorker(orderId: number, workerId: number) {
    const order = await this.orders.findOne({ where: { id: orderId } });
    if (!order || order.workerId !== workerId) throw new BizException('订单不存在', BizCode.FORBIDDEN);
    if (![OrderStatus.CHECKED_IN, OrderStatus.IN_SERVICE].includes(order.status)) {
      throw new BizException('当前状态不能完成服务', BizCode.ORDER_STATE);
    }
    order.status = OrderStatus.PENDING_ACCEPTANCE;
    order.completedAt = new Date();
    order.paymentStatus = PaymentStatus.ESCROWED;
    await this.orders.save(order);
    return this.serialize(order);
  }

  /** 用户验收：只有师傅已完工进入待验收的订单才能确认。 */
  async complete(orderId: number, customerId: number) {
    const order = await this.orders.findOne({ where: { id: orderId } });
    if (!order || order.customerId !== customerId) throw new BizException('订单不存在', BizCode.FORBIDDEN);
    return this.confirmAcceptance(order, 'customer');
  }

  /** 需求到期自动下架：只处理未接单且已过有效期的订单，逐单幂等并保留退款线索。 */
  async expireLeads() {
    const now = new Date();
    const rows = await this.orders.find({
      where: {
        status: In([OrderStatus.PENDING_PAYMENT, OrderStatus.PAID, OrderStatus.MATCHING]),
        workerId: IsNull(),
        expiresAt: LessThan(now),
      },
      take: 200,
    });
    const result: Array<{
      orderId: number; orderNo: string; wasPaid: boolean; ok: boolean; message?: string;
    }> = [];
    for (const order of rows) {
      try {
        // 二次校验防并发/临界时刻误下架。
        if (order.expiresAt && new Date(order.expiresAt).getTime() > now.getTime()) continue;
        const wasPaid = order.status === OrderStatus.PAID || order.paymentStatus === PaymentStatus.ESCROWED;
        order.status = OrderStatus.EXPIRED;
        await this.orders.save(order);
        result.push({ orderId: order.id, orderNo: order.orderNo, wasPaid, ok: true });
      } catch (e) {
        result.push({
          orderId: order.id,
          orderNo: order.orderNo,
          wasPaid: false,
          ok: false,
          message: (e as Error).message,
        });
      }
    }
    return result;
  }

  /** 超时自动确认：扫描待验收超时订单，逐单幂等确认（失败不影响其他订单）。 */
  async autoConfirmAcceptance(hours: number) {
    const cutoff = new Date(Date.now() - Math.max(1, hours) * 60 * 60 * 1000);
    const rows = await this.orders.find({
      where: { status: OrderStatus.PENDING_ACCEPTANCE, completedAt: LessThan(cutoff) },
      take: 100,
    });
    const result: Array<{ orderId: number; ok: boolean; message?: string }> = [];
    for (const order of rows) {
      try {
        await this.confirmAcceptance(order, 'timeout');
        result.push({ orderId: order.id, ok: true });
      } catch (e) {
        result.push({ orderId: order.id, ok: false, message: (e as Error).message });
      }
    }
    return result;
  }

  /** 客户确认与超时确认共用状态机：待验收 → 已完成，并累加师傅完单量。 */
  private async confirmAcceptance(order: Order, source: 'customer' | 'timeout') {
    if (order.status !== OrderStatus.PENDING_ACCEPTANCE) {
      throw new BizException(
        source === 'timeout' ? '订单不在待验收状态' : '当前状态不能验收',
        BizCode.ORDER_STATE,
      );
    }
    order.status = OrderStatus.COMPLETED;
    order.paymentStatus = PaymentStatus.SETTLED;
    order.confirmedAt = new Date();
    await this.orders.save(order);
    if (order.workerId) await this.workers.markCompleted(order.workerId);
    return this.serialize(order);
  }

  /** 评价写入后把订单推进到已评价，便于客户订单页与后台识别。 */
  async markRated(orderId: number) {
    const order = await this.orders.findOne({ where: { id: orderId } });
    if (!order) throw new BizException('订单不存在', BizCode.NOT_FOUND);
    if (order.status === OrderStatus.RATED) return this.serialize(order);
    if (order.status !== OrderStatus.COMPLETED) {
      throw new BizException('当前状态不能评价', BizCode.ORDER_STATE);
    }
    order.status = OrderStatus.RATED;
    await this.orders.save(order);
    return this.serialize(order);
  }

  /** 评价校验用内部查询：序列化结果不暴露 customerId，避免越权误判。 */
  async findForReview(orderId: number) {
    const order = await this.orders.findOne({ where: { id: orderId } });
    if (!order) throw new BizException('订单不存在', BizCode.NOT_FOUND);
    return {
      id: order.id,
      customerId: order.customerId,
      workerId: order.workerId,
      status: order.status,
    };
  }

  /** 自愈补漏：已确认但可能缺结算流水的订单，按完成时间倒序扫描。 */
  async listCompletedForSettlement() {
    return this.orders.find({
      where: { status: In([OrderStatus.COMPLETED, OrderStatus.RATED]) },
      order: { completedAt: 'DESC' },
      take: 200,
    });
  }

  async listCustomer(customerId: number) {
    return this.orders.find({ where: { customerId }, order: { createdAt: 'DESC' }, take: 50 });
  }

  async listWorker(workerId: number) {
    return this.orders.find({ where: { workerId }, order: { createdAt: 'DESC' }, take: 50 });
  }

  async detail(id: number) {
    const order = await this.orders.findOne({ where: { id } });
    if (!order) throw new BizException('订单不存在', BizCode.NOT_FOUND);
    return this.serialize(order);
  }

  private serialize(o: Order) {
    return {
      id: o.id,
      orderNo: o.orderNo,
      type: o.type,
      serviceType: o.serviceType,
      description: o.description,
      amount: Number(o.amount),
      status: o.status,
      paymentStatus: o.paymentStatus,
      serviceAt: o.serviceAt,
      acceptedAt: o.acceptedAt,
      checkedInAt: o.checkedInAt,
      startedAt: o.startedAt,
      completedAt: o.completedAt,
      confirmedAt: o.confirmedAt,
      expiresAt: o.expiresAt,
      address: o.address,
      matchRadius: o.matchRadius,
      workerId: o.workerId,
      assignMode: o.assignMode ?? 0,
      preferredWorkerId: o.preferredWorkerId ?? null,
      directState: o.directState ?? 0,
      decisionDeadline: o.decisionDeadline ?? null,
      directConfirmDeadline: o.directConfirmDeadline ?? null,
      grid: o.latitude && o.longitude ? geoHash(o.latitude, o.longitude) : null,
      createdAt: o.createdAt,
    };
  }
}
