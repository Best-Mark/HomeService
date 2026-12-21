import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { UserRole, WorkerStatus } from '../../common/constants';
import { BizException, BizCode } from '../../common/responses/biz.exception';
import { geoHash, haversine, formatDistance, estimateEtaMinutes } from '../lbs/utils/geo';
import { TrainingService } from '../training/training.service';
import { User } from '../users/entities/user.entity';
import { Worker } from './entities/worker.entity';

export interface RegisterWorkerInput {
  certificateCode: string;
  phone: string;
  realName?: string;
  skills: string[];
  idCardEncrypted?: string;
}

@Injectable()
export class WorkersService {
  constructor(
    @InjectRepository(Worker) private readonly workers: Repository<Worker>,
    @InjectRepository(User) private readonly users: Repository<User>,
    private readonly training: TrainingService,
  ) {}

  /** 师傅注册：证书校验 → 建档案 → 核销证书 → 赋 WORKER 角色，全程一码一人。 */
  async register(userId: number, dto: RegisterWorkerInput) {
    const existing = await this.workers.findOne({ where: { userId } });
    if (existing) throw new BizException('你已经完成师傅认证', BizCode.FORBIDDEN);

    const cert = await this.training.verifyForRegistration(dto.certificateCode, dto.phone);
    const worker = this.workers.create({
      userId,
      certificateCode: cert.code,
      realName: dto.realName || cert.traineeName,
      skills: dto.skills ?? [],
      idCardEncrypted: dto.idCardEncrypted ?? null,
      status: WorkerStatus.RESTING,
    });
    await this.workers.save(worker);
    await this.training.consume(cert.code, worker.id);

    const user = await this.users.findOne({ where: { id: userId } });
    if (user && !user.roles.includes(UserRole.WORKER)) {
      user.roles.push(UserRole.WORKER);
      await this.users.save(user);
    }
    return this.serialize(worker);
  }

  async me(userId: number) {
    const worker = await this.workers.findOne({ where: { userId } });
    if (!worker) throw new BizException('尚未完成师傅认证', BizCode.NOT_FOUND);
    return this.serialize(worker);
  }

  async updateProfile(userId: number, patch: { realName?: string; skills?: string[]; serviceGrids?: string[] }) {
    const worker = await this.workers.findOne({ where: { userId } });
    if (!worker) throw new BizException('尚未完成师傅认证', BizCode.NOT_FOUND);
    if (patch.realName) worker.realName = patch.realName;
    if (patch.skills) worker.skills = patch.skills;
    if (patch.serviceGrids) worker.serviceGrids = patch.serviceGrids;
    await this.workers.save(worker);
    return this.serialize(worker);
  }

  /** 接单中/休息中开关：只改状态，不触碰其它字段。 */
  async setStatus(userId: number, status: WorkerStatus) {
    const worker = await this.workers.findOne({ where: { userId } });
    if (!worker) throw new BizException('尚未完成师傅认证', BizCode.NOT_FOUND);
    worker.status = status;
    await this.workers.save(worker);
    return { status: worker.status };
  }

  /** 实时位置上报：GPS 由小程序采集，服务端只存结果并打 geohash 网格。 */
  async reportLocation(userId: number, lat: number, lng: number) {
    const worker = await this.workers.findOne({ where: { userId } });
    if (!worker) throw new BizException('尚未完成师傅认证', BizCode.NOT_FOUND);
    worker.latitude = lat;
    worker.longitude = lng;
    worker.locationUpdatedAt = new Date();
    const grids = worker.serviceGrids ?? [];
    const grid = geoHash(lat, lng, 7);
    if (!grids.includes(grid)) {
      worker.serviceGrids = [...grids, grid].slice(-20);
    }
    await this.workers.save(worker);
    return { grid, reportedAt: worker.locationUpdatedAt };
  }

  /** 附近可接单师傅（开发期用内存过滤；生产切 Redis GEO / MySQL 空间索引）。 */
  async findNearby(lat: number, lng: number, radiusMeters = 5000, skill?: string) {
    const workers = await this.workers.find({ where: { status: WorkerStatus.ONLINE } });
    return workers
      .filter((w) => (skill ? (w.skills ?? []).includes(skill) : true))
      .map((w) => {
        const meters =
          w.latitude !== null && w.longitude !== null
            ? Math.round(haversine(lat, lng, w.latitude, w.longitude))
            : Number.MAX_SAFE_INTEGER;
        return {
          id: w.id,
          name: w.realName,
          skills: w.skills ?? [],
          rating: Number(w.rating),
          completedOrders: w.completedOrders,
          meters,
          distanceText: formatDistance(meters),
          etaMinutes: estimateEtaMinutes(meters),
          grid: w.latitude !== null && w.longitude !== null ? geoHash(w.latitude, w.longitude) : null,
        };
      })
      .filter((w) => w.meters <= radiusMeters)
      .sort((a, b) => a.meters - b.meters);
  }

  async findById(id: number) {
    const worker = await this.workers.findOne({ where: { id } });
    if (!worker) throw new BizException('师傅不存在', BizCode.NOT_FOUND);
    return this.serialize(worker);
  }

  /** 敏感字段（身份证密文等）默认 select:false，序列化再兜一层，防止误泄漏。 */
  private serialize(w: Worker) {
    return {
      id: w.id,
      userId: w.userId,
      certificateCode: w.certificateCode,
      realName: w.realName,
      skills: w.skills ?? [],
      rating: Number(w.rating),
      completedOrders: w.completedOrders,
      status: w.status,
      latitude: w.latitude,
      longitude: w.longitude,
      createdAt: w.createdAt,
    };
  }
}
