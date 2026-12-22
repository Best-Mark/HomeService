import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { OrderStatus } from '../../common/constants';
import { BizException, BizCode } from '../../common/responses/biz.exception';
import { OrdersService } from '../orders/orders.service';
import { WorkersService } from '../workers/workers.service';
import { CreateReviewDto } from './dto/review.dto';
import { Review } from './entities/review.entity';

@Injectable()
export class ReviewsService {
  constructor(
    @InjectRepository(Review) private readonly reviews: Repository<Review>,
    private readonly orders: OrdersService,
    private readonly workers: WorkersService,
  ) {}

  /** 一单一评：客户确认完成后方可评价，评分回填师傅档案用于推荐。 */
  async rate(customerId: number, orderId: number, dto: CreateReviewDto) {
    // 序列化结果不暴露 customerId，必须走内部查询校验归属，否则所有评价都会被误判越权。
    const order = await this.orders.findForReview(orderId);
    if (order.customerId !== customerId) throw new BizException('不是你的订单', BizCode.FORBIDDEN);
    if (![OrderStatus.COMPLETED, OrderStatus.RATED].includes(order.status)) {
      throw new BizException('服务完成并确认后才能评价', BizCode.ORDER_STATE);
    }
    const existing = await this.reviews.findOne({ where: { orderId } });
    if (existing) throw new BizException('该订单已评价', BizCode.FORBIDDEN);
    if (!order.workerId) throw new BizException('订单未绑定师傅，无法评价', BizCode.ORDER_STATE);

    const rating = Number(dto.rating);
    if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
      throw new BizException('评分必须是 1-5 的整数', BizCode.ORDER_STATE);
    }

    const row = this.reviews.create({
      orderId,
      workerId: order.workerId,
      customerId,
      rating,
      comment: dto.comment?.trim() || null,
    });
    try {
      await this.reviews.save(row);
    } catch (e) {
      if (/unique|duplicate/i.test((e as Error).message)) {
        throw new BizException('该订单已评价', BizCode.FORBIDDEN);
      }
      throw e;
    }
    await this.recalc(order.workerId);
    await this.orders.markRated(orderId);
    return this.serialize(row);
  }

  /** C 端展示师傅评价：只返回展示字段，不暴露客户 ID。 */
  async byWorker(workerId: number, limit = 20) {
    const rows = await this.reviews.find({
      where: { workerId },
      order: { createdAt: 'DESC' },
      take: Math.min(Math.max(Number(limit) || 20, 1), 50),
    });
    return rows.map((row) => this.serialize(row));
  }

  async stats(workerId: number) {
    const rows = await this.reviews.find({ where: { workerId } });
    if (!rows.length) return { rating: 5, reviewCount: 0 };
    const sum = rows.reduce((acc, row) => acc + Number(row.rating), 0);
    return { rating: Math.round((sum / rows.length) * 100) / 100, reviewCount: rows.length };
  }

  private async recalc(workerId: number) {
    const stats = await this.stats(workerId);
    await this.workers.setReviewStats(workerId, stats.rating, stats.reviewCount);
  }

  private serialize(row: Review) {
    return {
      id: row.id,
      orderId: row.orderId,
      rating: row.rating,
      comment: row.comment,
      createdAt: row.createdAt,
    };
  }
}
