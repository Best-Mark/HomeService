import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { WorkerServiceStatus } from '../../common/constants';
import { BizException, BizCode } from '../../common/responses/biz.exception';
import { inviteCode } from '../../common/utils/id';
import { UsersService } from '../users/users.service';
import { WorkersService } from '../workers/workers.service';
import { CreateWorkerServiceDto, UpdateWorkerServiceDto } from './dto/worker-service.dto';
import { WorkerService } from './entities/worker-service.entity';

@Injectable()
export class WorkerServicesService {
  constructor(
    @InjectRepository(WorkerService) private readonly services: Repository<WorkerService>,
    private readonly workers: WorkersService,
    private readonly users: UsersService,
  ) {}

  async mine(userId: number) {
    const worker = await this.workers.me(userId);
    const rows = await this.services.find({
      where: { workerId: worker.id },
      order: { updatedAt: 'DESC' },
    });
    return rows.map((row) => this.serialize(row));
  }

  async create(userId: number, dto: CreateWorkerServiceDto) {
    const worker = await this.workers.me(userId);
    const serviceType = await this.users.assertServiceType(dto.serviceType);
    let promoCode = inviteCode(10);
    while (await this.services.findOne({ where: { promoCode } })) promoCode = inviteCode(10);

    const row = this.services.create({
      workerId: worker.id,
      title: dto.title.trim(),
      serviceType,
      description: dto.description?.trim() || null,
      price: Number(dto.price).toFixed(2),
      durationHours: dto.durationHours ?? 1,
      coverUrl: dto.coverUrl?.trim() || null,
      promoCode,
      status: WorkerServiceStatus.ONLINE,
      viewCount: 0,
      orderCount: 0,
    });
    await this.services.save(row);
    return this.serialize(row);
  }

  async update(userId: number, id: number, dto: UpdateWorkerServiceDto) {
    const row = await this.owned(userId, id);
    if (dto.title !== undefined) row.title = dto.title.trim();
    if (dto.serviceType !== undefined) row.serviceType = await this.users.assertServiceType(dto.serviceType);
    if (dto.description !== undefined) row.description = dto.description.trim() || null;
    if (dto.price !== undefined) row.price = Number(dto.price).toFixed(2);
    if (dto.durationHours !== undefined) row.durationHours = dto.durationHours;
    if (dto.coverUrl !== undefined) row.coverUrl = dto.coverUrl.trim() || null;
    await this.services.save(row);
    return this.serialize(row);
  }

  async setStatus(userId: number, id: number, status: WorkerServiceStatus) {
    const row = await this.owned(userId, id);
    row.status = status;
    await this.services.save(row);
    return this.serialize(row);
  }

  async remove(userId: number, id: number) {
    const row = await this.owned(userId, id);
    await this.services.remove(row);
    return { id, removed: true };
  }

  /** C 端公开服务列表：仅上架服务，按服务类型筛选，不暴露师傅隐私字段。 */
  async publicList(serviceType?: string, limit = 50) {
    const type = serviceType?.trim();
    const rows = await this.services.find({
      where: {
        status: WorkerServiceStatus.ONLINE,
        ...(type ? { serviceType: type } : {}),
      },
      order: { updatedAt: 'DESC' },
      take: Math.min(Math.max(Number(limit) || 50, 1), 50),
    });
    const workers = new Map<number, any>();
    const result: any[] = [];
    for (const row of rows) {
      if (!workers.has(row.workerId)) {
        try {
          workers.set(row.workerId, await this.workers.findById(row.workerId));
        } catch {
          workers.set(row.workerId, null);
        }
      }
      const worker = workers.get(row.workerId);
      if (!worker) continue;
      result.push({
        id: row.id,
        title: row.title,
        serviceType: row.serviceType,
        description: row.description,
        price: Number(row.price),
        durationHours: row.durationHours,
        coverUrl: row.coverUrl,
        promoCode: row.promoCode,
        worker: {
          name: worker.realName,
          rating: worker.rating,
          completedOrders: worker.completedOrders,
          skills: worker.skills,
        },
      });
    }
    return result;
  }

  /** 公开分享页：只暴露展示信息，不返回 workerId/userId。 */
  async publicByCode(promoCode: string) {
    const row = await this.services.findOne({ where: { promoCode: promoCode.trim().toUpperCase() } });
    if (!row) throw new BizException('推广链接不存在', BizCode.NOT_FOUND);
    row.viewCount += 1;
    await this.services.save(row);

    const worker = await this.workers.findById(row.workerId);
    return {
      id: row.id,
      title: row.title,
      serviceType: row.serviceType,
      description: row.description,
      price: Number(row.price),
      durationHours: row.durationHours,
      coverUrl: row.coverUrl,
      promoCode: row.promoCode,
      status: row.status,
      worker: {
        name: worker.realName,
        rating: worker.rating,
        completedOrders: worker.completedOrders,
        skills: worker.skills,
      },
    };
  }

  private async owned(userId: number, id: number) {
    const worker = await this.workers.me(userId);
    const row = await this.services.findOne({ where: { id } });
    if (!row || row.workerId !== worker.id) {
      throw new BizException('服务不存在或不属于你', BizCode.FORBIDDEN);
    }
    return row;
  }

  private serialize(row: WorkerService) {
    return {
      id: row.id,
      title: row.title,
      serviceType: row.serviceType,
      description: row.description,
      price: Number(row.price),
      durationHours: row.durationHours,
      coverUrl: row.coverUrl,
      promoCode: row.promoCode,
      status: row.status,
      viewCount: row.viewCount,
      orderCount: row.orderCount,
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
    };
  }
}
