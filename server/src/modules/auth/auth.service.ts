import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { UserRole, UserStatus } from '../../common/constants';
import { BizException, BizCode } from '../../common/responses/biz.exception';
import { hmac, hashPassword, verifyPassword } from '../../common/utils/crypto';
import { inviteCode } from '../../common/utils/id';
import { User } from '../users/entities/user.entity';
import { JwtPayload } from './auth.strategy';

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);

  constructor(
    @InjectRepository(User) private readonly users: Repository<User>,
    private readonly jwt: JwtService,
    private readonly config: ConfigService,
  ) {}

  /** 微信 code2session：一次性 code，失败必须重新 wx.login 取新 code，禁止重试。 */
  async wxLogin(code: string, app = 'wechat', nickname?: string, avatar?: string) {
    if (app !== 'wechat') {
      throw new BizException('当前仅开放微信小程序登录，其它小程序正在适配中', BizCode.FORBIDDEN);
    }
    const appId = this.config.get<string>('wechat.appId');
    const secret = this.config.get<string>('wechat.secret');
    if (!appId || !secret) {
      throw new BizException('服务端尚未配置微信登录凭据（WX_APPID / WX_SECRET）', BizCode.FORBIDDEN);
    }

    const url =
      `https://api.weixin.qq.com/sns/jscode2session?appid=${appId}` +
      `&secret=${secret}&js_code=${encodeURIComponent(code)}&grant_type=authorization_code`;

    let session: { openid?: string; unionid?: string; errcode?: number; errmsg?: string };
    try {
      // 外部调用必须带超时 + try/catch，禁止静默吞错（自愈/健壮约束）
      const res = await fetch(url, { signal: AbortSignal.timeout(8000) });
      session = await res.json();
    } catch (e) {
      this.logger.warn(`微信登录请求失败: ${(e as Error).message}`);
      throw new BizException('微信登录服务暂时不可用，请稍后重试', BizCode.UNAUTHORIZED);
    }

    if (session.errcode || !session.openid) {
      throw new BizException(
        `微信登录失败：${session.errmsg ?? 'code 无效或已消费，请重新获取'}`,
        BizCode.UNAUTHORIZED,
      );
    }

    let user = await this.users.findOne({ where: { openid: session.openid } });
    if (!user) {
      if (session.unionid) {
        user = await this.users.findOne({ where: { unionid: session.unionid } });
      }
      if (!user) {
        user = this.users.create({
          openid: session.openid,
          unionid: session.unionid ?? null,
          username: null,
          nickname: nickname || '微信用户',
          avatar: avatar || null,
          roles: [UserRole.CUSTOMER],
          status: UserStatus.ACTIVE,
          inviteCode: inviteCode(),
        });
        await this.users.save(user);
      } else if (!user.openid) {
        user.openid = session.openid;
        await this.users.save(user);
      }
    }

    // 微信头像/昵称只作默认值：用户自定义后（nickname != '微信用户'）不再覆盖
    if (user.nickname === '微信用户' && nickname) {
      user.nickname = nickname;
      if (avatar) user.avatar = avatar;
      await this.users.save(user);
    }
    user.lastLoginAt = new Date();
    await this.users.save(user);

    return this.sign(user);
  }

  /** 手机号验证码登录：未注册自动建号（开发期固定验证码由 DEV_SMS_CODE 控制）。 */
  async phoneLogin(phone: string, code: string) {
    const devCode = this.config.get<string>('auth.devSmsCode') ?? '123456';
    if (code !== devCode && this.config.get<string>('app.env') !== 'production') {
      throw new BizException(`验证码错误（开发环境为 ${devCode}）`, BizCode.UNAUTHORIZED);
    }
    if (code !== devCode) throw new BizException('验证码错误或已过期', BizCode.UNAUTHORIZED);

    const phoneHash = hmac(phone, this.config.get<string>('auth.jwtSecret'));
    let user = await this.users.findOne({ where: { phoneHash } });
    if (!user) {
      user = this.users.create({
        phone,
        phoneHash,
        username: null,
        nickname: `用户${phone.slice(-4)}`,
        roles: [UserRole.CUSTOMER],
        status: UserStatus.ACTIVE,
        inviteCode: inviteCode(),
      });
      await this.users.save(user);
    }
    user.lastLoginAt = new Date();
    await this.users.save(user);
    return this.sign(user);
  }

  /** 运营后台账号密码登录。 */
  async adminLogin(username: string, password: string) {
    const user = await this.users.findOne({ where: { username } , select: ['id', 'username', 'passwordHash', 'roles', 'status', 'nickname', 'avatar'] });
    if (!user || !user.passwordHash || !verifyPassword(password, user.passwordHash)) {
      throw new BizException('账号或密码错误', BizCode.UNAUTHORIZED);
    }
    if (user.status !== UserStatus.ACTIVE) {
      throw new BizException('账号已停用，请联系管理员', BizCode.FORBIDDEN);
    }
    if (!user.roles.includes(UserRole.ADMIN)) {
      throw new BizException('该账号无运营后台权限', BizCode.FORBIDDEN);
    }
    user.lastLoginAt = new Date();
    await this.users.save(user);
    return this.sign(user);
  }

  /** 手机号绑定（微信登录后补手机号）。 */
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

  /** 纯函数：签发 token，所有登录入口共用，避免各签各的导致 payload 漂移。 */
  sign(user: User) {
    const payload: JwtPayload = {
      sub: user.id,
      username: user.username ?? null,
      roles: user.roles,
    };
    return {
      accessToken: this.jwt.sign(payload),
      expiresIn: this.config.get<string>('auth.jwtExpiresIn'),
      user: {
        id: user.id,
        nickname: user.nickname,
        avatar: user.avatar,
        roles: user.roles,
        hasPhone: !!user.phone,
      },
    };
  }

  /** 供其它模块校验密码（后台改密等）。 */
  hashPassword = hashPassword;
}
