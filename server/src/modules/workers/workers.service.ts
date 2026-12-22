import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { UserRole, WorkerStatus } from '../../common/constants';
import { BizException, BizCode } from '../../common/responses/biz.exception';
import { decryptSensitive, encryptSensitive, hmac, maskIdCard } from '../../common/utils/crypto';
import { geoHash, haversine, formatDistance, estimateEtaMinutes } from '../lbs/utils/geo';
import { TrainingService } from '../training/training.service';
import { User } from '../users/entities/user.entity';
import { Worker } from './entities/worker.entity';
import { WorkerFavorite } from './entities/worker-favorite.entity';
import { IdentityAssistService, IdentitySide } from './identity-assist.service';
import { normalizeIdCard, normalizeRealName } from './identity';

export interface RegisterWorkerInput {
  certificateCode: string;
  phone: string;
  /** 兼容旧客户端入参；注册不再采集实名，最终以个人中心确认为准。 */
  realName?: string;
  idCard?: string;
  skills?: string[];
}

export interface VerifyIdentityInput {
  realName: string;
  idCard: string;
  frontToken?: string;
  backToken?: string;
}

@Injectable()
export class WorkersService {
  constructor(
    @InjectRepository(Worker) private readonly workers: Repository<Worker>,
    @InjectRepository(User) private readonly users: Repository<User>,
    @InjectRepository(WorkerFavorite) private readonly favorites: Repository<WorkerFavorite>,
    private readonly training: TrainingService,
    private readonly config: ConfigService,
    private readonly identityAssist: IdentityAssistService,
  ) {}

  /** 身份证 HMAC 唯一性：同一身份证不能对应多个师傅档案，防止一人多号。 */
  private async assertIdCardUnique(idCardHash: string, exceptWorkerId?: number) {
    const exists = await this.workers.findOne({ where: { idCardHash } });
    if (exists && exists.id !== exceptWorkerId) {
      throw new BizException('该身份证已认证过其他师傅账号，请勿重复注册', BizCode.FORBIDDEN);
    }
  }

  private idCardFields(idCard: string) {
    const secret = this.config.get<string>('auth.jwtSecret') ?? '';
    return {
      idCardHash: hmac(idCard, secret),
      idCardEncrypted: encryptSensitive(idCard, secret),
      verifiedAt: new Date(),
    };
  }

  /**
   * 师傅注册：只做证书校验 → 建档案 → 核销 → 赋 WORKER 角色，一证一码一人。
   * 实名（姓名/身份证/证件照）移到个人中心分步完成，注册不再一次性收集敏感资料。
   */
  async register(userId: number, dto: RegisterWorkerInput) {
    const existing = await this.workers.findOne({ where: { userId } });
    if (existing) throw new BizException('你已经完成师傅认证', BizCode.FORBIDDEN);

    const cert = await this.training.verifyForRegistration(dto.certificateCode, dto.phone);
    // 技能认可以证书为准：证书带工种时强制采用，杜绝师傅自填未培训技能；老证书无工种时兼容旧入参。
    const skills = cert.skills.length ? cert.skills : (dto.skills ?? []);
    const worker = this.workers.create({
      userId,
      certificateCode: cert.code,
      // 展示名先取证书学员姓名，最终实名在个人中心确认时再校验并覆盖。
      realName: cert.traineeName?.trim() || '待实名',
      skills,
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

  /** 分步实名第 1 步：上传证件照到私有目录，只回 token，不回可公开访问的 URL。 */
  async uploadIdentityPhoto(
    userId: number,
    side: IdentitySide,
    file: { buffer: Buffer; mimetype: string } | undefined,
  ) {
    if (!file?.buffer?.length) throw new BizException('请选择要上传的证件照', BizCode.FORBIDDEN);
    return this.identityAssist.savePhoto(userId, side, file.buffer, file.mimetype);
  }

  /** 分步实名第 2 步：OCR 只做预填，结果不落库，最终由用户确认后提交。 */
  async recognizeIdentity(userId: number, token: string, side: IdentitySide) {
    return this.identityAssist.recognize(userId, token, side);
  }

  /**
   * 分步实名第 3 步：用户确认后提交。校验格式、证书姓名一致性、身份证唯一性，
   * 带照片 token 时先校验归属再留档；不改技能/状态等任何其它字段。
   */
  async verifyIdentity(userId: number, dto: VerifyIdentityInput) {
    const worker = await this.workers.findOne({ where: { userId } });
    if (!worker) throw new BizException('尚未完成师傅认证', BizCode.NOT_FOUND);
    const idCard = normalizeIdCard(dto.idCard);
    const realName = normalizeRealName(dto.realName);

    const cert = await this.training.certificateByCode(worker.certificateCode);
    if (cert?.traineeName?.trim() && cert.traineeName.trim() !== realName) {
      throw new BizException('真实姓名与结业证书学员姓名不一致，请联系培训机构', BizCode.FORBIDDEN);
    }

    const fields = this.idCardFields(idCard);
    await this.assertIdCardUnique(fields.idCardHash, worker.id);

    const photos: Partial<Worker> = {};
    if (dto.frontToken) {
      this.identityAssist.readPhoto(userId, dto.frontToken, 'front');
      photos.idPhotoFront = dto.frontToken;
    }
    if (dto.backToken) {
      this.identityAssist.readPhoto(userId, dto.backToken, 'back');
      photos.idPhotoBack = dto.backToken;
    }

    Object.assign(worker, fields, photos, { realName });
    await this.workers.save(worker);
    return this.serialize(worker);
  }

  /**
   * 已认证师傅追加技能：学新工种时由机构另发一张证书码，核销后并入档案技能。
   * 一码仍是一人；同一张码不能重复追加，追加范围严格等于新证书工种。
   */
  async claimCertificate(userId: number, dto: { certificateCode: string; phone: string }) {
    const worker = await this.workers.findOne({ where: { userId } });
    if (!worker) throw new BizException('尚未完成师傅认证', BizCode.NOT_FOUND);
    const cert = await this.training.verifyForRegistration(dto.certificateCode, dto.phone);
    if (!cert.skills.length) throw new BizException('该证书未绑定培训工种，无法追加技能');
    await this.training.consume(cert.code, worker.id);
    const merged = Array.from(new Set([...(worker.skills ?? []), ...cert.skills]));
    worker.skills = merged;
    await this.workers.save(worker);
    return this.serialize(worker);
  }

  async updateProfile(userId: number, patch: { realName?: string; skills?: string[]; serviceGrids?: string[] }) {
    const worker = await this.workers.findOne({ where: { userId } });
    if (!worker) throw new BizException('尚未完成师傅认证', BizCode.NOT_FOUND);
    if (patch.realName) worker.realName = patch.realName;
    if (patch.skills) {
      // 技能边界 = 名下所有已核销证书的并集：追加授权后自动放宽，仍不能自行新增未培训工种。
      const allowed = await this.training.skillsOfWorker(worker.id);
      if (allowed.length) {
        const extra = patch.skills.filter((skill) => !allowed.includes(skill));
        if (extra.length) {
          throw new BizException(
            `技能「${extra.join('、')}」不在结业证书授权范围内，请先完成对应工种培训`,
            BizCode.FORBIDDEN,
          );
        }
      }
      worker.skills = patch.skills;
    }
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

  /** 订单确认完成时累加完单量（幂等由订单状态机保证，不会重复调用）。 */
  async markCompleted(workerId: number) {
    await this.workers.increment({ id: workerId }, 'completedOrders', 1);
  }

  /** 评价写入后回填师傅评分与评价数，推荐排序直接消费该结果。 */
  async setReviewStats(workerId: number, rating: number, reviewCount: number) {
    const worker = await this.workers.findOne({ where: { id: workerId } });
    if (!worker) throw new BizException('师傅不存在', BizCode.NOT_FOUND);
    worker.rating = rating.toFixed(2);
    worker.reviewCount = reviewCount;
    await this.workers.save(worker);
    return this.serialize(worker);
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
          reviewCount: w.reviewCount ?? 0,
          meters,
          distanceText: formatDistance(meters),
          etaMinutes: estimateEtaMinutes(meters),
          grid: w.latitude !== null && w.longitude !== null ? geoHash(w.latitude, w.longitude) : null,
        };
      })
      .filter((w) => w.meters <= radiusMeters)
      .sort((a, b) => {
        // 推荐排序：评分优先，同分时距离近的靠前；评分来自真实评价而非默认值。
        const scoreA = a.rating * 10 - a.meters / 1000;
        const scoreB = b.rating * 10 - b.meters / 1000;
        return scoreB - scoreA;
      });
  }

  async findById(id: number) {
    const worker = await this.workers.findOne({ where: { id } });
    if (!worker) throw new BizException('师傅不存在', BizCode.NOT_FOUND);
    return this.serialize(worker);
  }

  /** 关注师傅：幂等，重复关注不报错；只能关注存在的师傅档案。 */
  async favorite(userId: number, workerId: number) {
    const worker = await this.workers.findOne({ where: { id: workerId } });
    if (!worker) throw new BizException('师傅不存在', BizCode.NOT_FOUND);
    const exists = await this.favorites.findOne({ where: { userId, workerId } });
    if (!exists) {
      await this.favorites.save(this.favorites.create({ userId, workerId }));
    }
    return { workerId, favorited: true, fans: await this.favorites.count({ where: { workerId } }) };
  }

  /** 取消关注：幂等，未关注也返回成功。 */
  async unfavorite(userId: number, workerId: number) {
    await this.favorites.delete({ userId, workerId });
    return { workerId, favorited: false, fans: await this.favorites.count({ where: { workerId } }) };
  }

  /** 我关注哪些师傅：只返回本人关注列表，绝不暴露其他用户的关注关系。 */
  async myFavorites(userId: number) {
    const rows = await this.favorites.find({ where: { userId }, order: { createdAt: 'DESC' } });
    if (!rows.length) return [];
    const ids = rows.map((r) => r.workerId);
    const workers = await this.workers.findByIds(ids);
    const byId = new Map(workers.map((w) => [w.id, w]));
    return rows
      .map((r) => byId.get(r.workerId))
      .filter((w): w is Worker => !!w)
      .map((w) => this.serialize(w));
  }

  /** 我是否已关注某师傅 + 该师傅粉丝数（公开数字，不含关注人身份）。 */
  async favoriteStatus(userId: number, workerId: number) {
    const worker = await this.workers.findOne({ where: { id: workerId } });
    if (!worker) throw new BizException('师傅不存在', BizCode.NOT_FOUND);
    const favorited = !!(await this.favorites.findOne({ where: { userId, workerId } }));
    return { workerId, favorited, fans: await this.favorites.count({ where: { workerId } }) };
  }

  /** 师傅粉丝数（公开）：只回数字，不涉及关注人列表。 */
  async fansCount(workerId: number) {
    return { workerId, fans: await this.favorites.count({ where: { workerId } }) };
  }

  /** 敏感字段（身份证密文等）默认 select:false，序列化只给脱敏号与实名状态，绝不回明文/密文。 */
  private serialize(w: Worker) {
    let idCardMasked = '';
    if (w.idCardHash) {
      const secret = this.config.get<string>('auth.jwtSecret') ?? '';
      idCardMasked = maskIdCard(decryptSensitive(w.idCardEncrypted ?? '', secret));
    }
    return {
      id: w.id,
      userId: w.userId,
      certificateCode: w.certificateCode,
      realName: w.realName,
      idCardMasked,
      identityVerified: !!w.idCardHash,
      verifiedAt: w.verifiedAt,
      // 只回上传状态，绝不回 token/文件地址/密文。
      identityPhotos: { front: !!w.idPhotoFront, back: !!w.idPhotoBack },
      skills: w.skills ?? [],
      rating: Number(w.rating),
      reviewCount: w.reviewCount ?? 0,
      completedOrders: w.completedOrders,
      status: w.status,
      latitude: w.latitude,
      longitude: w.longitude,
      createdAt: w.createdAt,
    };
  }
}
