import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import {
  DEFAULT_SERVICE_TYPES,
  ORDER_STATUS_LABEL,
  OrderStatus,
  OrderType,
  SettlementStatus,
  SETTLEMENT_STATUS_LABEL,
  ServiceTypeItem,
  UserRole,
  UserStatus,
  WorkerStatus,
} from '../../common/constants';
import { BizException, BizCode } from '../../common/responses/biz.exception';
import { hashPassword, hmac } from '../../common/utils/crypto';
import { inviteCode } from '../../common/utils/id';
import { SystemConfig } from './entities/system-config.entity';
import { DEFAULT_SITE_INFO } from '../system/site-config';
import { User } from './entities/user.entity';

@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(User) private readonly users: Repository<User>,
    @InjectRepository(SystemConfig) private readonly configs: Repository<SystemConfig>,
    private readonly config: ConfigService,
  ) {}

  /** 账户资料：严格只返回 users 表字段，绝不混入名片/师傅档案。 */
  async me(userId: number) {
    const user = await this.users.findOne({ where: { id: userId } });
    if (!user) throw new BizException('用户不存在', BizCode.NOT_FOUND);
    return {
      id: user.id,
      nickname: user.nickname,
      avatar: user.avatar,
      phone: user.phone ? user.phone.replace(/^(\d{3})\d{4}(\d{4})$/, '$1****$2') : null,
      roles: user.roles,
      status: user.status,
      inviteCode: user.inviteCode,
      createdAt: user.createdAt,
    };
  }

  async updateProfile(userId: number, patch: { nickname?: string; avatar?: string }) {
    const user = await this.users.findOne({ where: { id: userId } });
    if (!user) throw new BizException('用户不存在', BizCode.NOT_FOUND);
    if (patch.nickname !== undefined) user.nickname = patch.nickname.slice(0, 32);
    if (patch.avatar !== undefined) user.avatar = patch.avatar;
    await this.users.save(user);
    return this.me(userId);
  }

  /** 申请成为培训机构/企业/领班：提交后由运营审核赋予角色。 */
  async applyRole(userId: number, role: UserRole, extra: { companyName?: string }) {
    if (![UserRole.COMPANY, UserRole.INSTITUTION, UserRole.LEADER].includes(role)) {
      throw new BizException('不支持申请该角色', BizCode.FORBIDDEN);
    }
    const user = await this.users.findOne({ where: { id: userId } });
    if (!user) throw new BizException('用户不存在', BizCode.NOT_FOUND);
    if (user.roles.includes(role)) throw new BizException('已拥有该角色', BizCode.FORBIDDEN);
    user.roles.push(role);
    await this.users.save(user);
    return { roles: user.roles, companyName: extra.companyName ?? null };
  }

  /** 手机号绑定（微信登录补手机号）：更新 users 专属字段。 */
  async bindPhone(userId: number, phone: string, code: string) {
    const devCode = this.config.get<string>('auth.devSmsCode') ?? '123456';
    if (code !== devCode) throw new BizException('验证码错误或已过期', BizCode.UNAUTHORIZED);
    const phoneHash = hmac(phone, this.config.get<string>('auth.jwtSecret'));
    const exists = await this.users.findOne({ where: { phoneHash } });
    if (exists && exists.id !== userId) {
      throw new BizException('该手机号已被其他账号绑定', BizCode.FORBIDDEN);
    }
    await this.users.update(userId, { phone, phoneHash });
    return { bound: true };
  }

  /** 前端枚举与服务类型唯一真相源，避免小程序/后台硬编码状态值。 */
  async meta() {
    return {
      userRoles: UserRole,
      userStatus: UserStatus,
      workerStatus: WorkerStatus,
      orderType: OrderType,
      orderStatus: OrderStatus,
      orderStatusLabel: ORDER_STATUS_LABEL,
      settlementStatus: SettlementStatus,
      settlementStatusLabel: SETTLEMENT_STATUS_LABEL,
      serviceTypes: await this.serviceTypes(),
    };
  }

  /** 服务类型目录：配置中心可覆盖默认值，脏值一律回落默认，避免全站选项消失。 */
  async serviceTypes(): Promise<ServiceTypeItem[]> {
    const raw = await this.getConfig('service_types');
    if (!raw) return DEFAULT_SERVICE_TYPES;
    try {
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) return DEFAULT_SERVICE_TYPES;
      const list = parsed
        .filter((item) => item && typeof item === 'object' && item.enabled !== false)
        .map((item: any) => ({
          key: String(item.key ?? item.name ?? '').trim(),
          name: String(item.name ?? item.key ?? '').trim(),
          icon: String(item.icon ?? '').trim(),
          desc: String(item.desc ?? '').trim(),
          group: String(item.group ?? '其他服务').trim() || '其他服务',
        }))
        .filter((item) => item.key && item.name);
      return list.length ? list : DEFAULT_SERVICE_TYPES;
    } catch {
      return DEFAULT_SERVICE_TYPES;
    }
  }

  /** 发布校验：只允许目录内类型，防止自由文本导致 C 端无法归类展示。 */
  async assertServiceType(value: string) {
    const name = String(value ?? '').trim();
    const allowed = await this.serviceTypes();
    if (!allowed.some((item) => item.key === name)) {
      throw new BizException('不支持的服务类型，请从列表中选择');
    }
    return name;
  }

  /** 启动自愈：确保超级管理员存在（幂等，已有则跳过，绝不覆盖改过的密码）。 */
  async ensureAdmin() {
    const username = this.config.get<string>('auth.adminDefaultUsername');
    const password = this.config.get<string>('auth.adminDefaultPassword');
    const existing = await this.users.findOne({ where: { username } });
    if (existing) return;
    const admin = this.users.create({
      username,
      passwordHash: hashPassword(password),
      nickname: '平台运营',
      roles: [UserRole.ADMIN],
      status: UserStatus.ACTIVE,
      inviteCode: inviteCode(),
    });
    await this.users.save(admin);
  }

  /** 启动自愈：补种子配置（INSERT OR IGNORE 语义，不覆盖运营已改的值）。 */
  async ensureSeedConfigs() {
    const seeds: Array<{ key: string; value: string; description: string }> = [
      { key: 'commission_rate', value: '10', description: '平台佣金比例 %' },
      { key: 'lbs_fence_radius_m', value: '200', description: '上门签到围栏半径（米）' },
      { key: 'lbs_default_radius_m', value: '5000', description: '抢单大厅默认距离筛选（米）' },
      {
        key: 'service_types',
        value: JSON.stringify(DEFAULT_SERVICE_TYPES),
        description: '服务类型目录（客户发布/师傅推广/C端展示共用）',
      },
      { key: 'max_concurrent_orders', value: '5', description: '师傅同时进行中订单上限（防囤单）' },
      { key: 'retention_days', value: '30', description: '商单质保金冻结天数' },
      { key: 'insurance_enabled', value: 'true', description: '商单强制投保开关' },
      { key: 'leader_commission_rate', value: '8', description: '领班管理提成比例 %' },
      { key: 'site_info', value: JSON.stringify(DEFAULT_SITE_INFO), description: '网站管理：LOGO/标题/关键词/简介（SEO）' },
      { key: 'withdraw_min_amount', value: '10', description: '师傅单笔最低提现金额（元）' },
      { key: 'withdraw_daily_limit', value: '3', description: '师傅每日提现次数上限' },
      { key: 'order_auto_confirm_hours', value: '24', description: '待验收订单超时自动确认（小时）' },
      { key: 'lead_ttl_hours', value: '72', description: '发布需求默认有效期（小时），到期未接单自动下架' },
    ];
    for (const seed of seeds) {
      const exists = await this.configs.findOne({ where: { key: seed.key } });
      if (!exists) await this.configs.save(this.configs.create(seed));
    }
  }

  /** 后台读取/修改配置（值以 DB 为准，磁盘 .env 只做初始种子）。 */
  async getConfig(key: string, fallback?: string) {
    const row = await this.configs.findOne({ where: { key } });
    return row?.value ?? fallback ?? null;
  }

  async setConfig(key: string, value: string) {
    const row = await this.configs.findOne({ where: { key } });
    if (row) {
      row.value = value;
      await this.configs.save(row);
    } else {
      await this.configs.save(this.configs.create({ key, value }));
    }
    return { key, value };
  }
}
