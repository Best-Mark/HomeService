"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
var AuthService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.AuthService = void 0;
const common_1 = require("@nestjs/common");
const config_1 = require("@nestjs/config");
const jwt_1 = require("@nestjs/jwt");
const typeorm_1 = require("@nestjs/typeorm");
const typeorm_2 = require("typeorm");
const constants_1 = require("../../common/constants");
const biz_exception_1 = require("../../common/responses/biz.exception");
const crypto_1 = require("../../common/utils/crypto");
const id_1 = require("../../common/utils/id");
const user_entity_1 = require("../users/entities/user.entity");
let AuthService = AuthService_1 = class AuthService {
    users;
    jwt;
    config;
    logger = new common_1.Logger(AuthService_1.name);
    constructor(users, jwt, config) {
        this.users = users;
        this.jwt = jwt;
        this.config = config;
    }
    async wxLogin(code, app = 'wechat', nickname, avatar) {
        if (app !== 'wechat') {
            throw new biz_exception_1.BizException('当前仅开放微信小程序登录，其它小程序正在适配中', biz_exception_1.BizCode.FORBIDDEN);
        }
        const appId = this.config.get('wechat.appId');
        const secret = this.config.get('wechat.secret');
        if (!appId || !secret) {
            throw new biz_exception_1.BizException('服务端尚未配置微信登录凭据（WX_APPID / WX_SECRET）', biz_exception_1.BizCode.FORBIDDEN);
        }
        const url = `https://api.weixin.qq.com/sns/jscode2session?appid=${appId}` +
            `&secret=${secret}&js_code=${encodeURIComponent(code)}&grant_type=authorization_code`;
        let session;
        try {
            const res = await fetch(url, { signal: AbortSignal.timeout(8000) });
            session = await res.json();
        }
        catch (e) {
            this.logger.warn(`微信登录请求失败: ${e.message}`);
            throw new biz_exception_1.BizException('微信登录服务暂时不可用，请稍后重试', biz_exception_1.BizCode.UNAUTHORIZED);
        }
        if (session.errcode || !session.openid) {
            throw new biz_exception_1.BizException(`微信登录失败：${session.errmsg ?? 'code 无效或已消费，请重新获取'}`, biz_exception_1.BizCode.UNAUTHORIZED);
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
                    roles: [constants_1.UserRole.CUSTOMER],
                    status: constants_1.UserStatus.ACTIVE,
                    inviteCode: (0, id_1.inviteCode)(),
                });
                await this.users.save(user);
            }
            else if (!user.openid) {
                user.openid = session.openid;
                await this.users.save(user);
            }
        }
        if (user.nickname === '微信用户' && nickname) {
            user.nickname = nickname;
            if (avatar)
                user.avatar = avatar;
            await this.users.save(user);
        }
        user.lastLoginAt = new Date();
        await this.users.save(user);
        return this.sign(user);
    }
    async phoneLogin(phone, code) {
        const devCode = this.config.get('auth.devSmsCode') ?? '123456';
        if (code !== devCode && this.config.get('app.env') !== 'production') {
            throw new biz_exception_1.BizException(`验证码错误（开发环境为 ${devCode}）`, biz_exception_1.BizCode.UNAUTHORIZED);
        }
        if (code !== devCode)
            throw new biz_exception_1.BizException('验证码错误或已过期', biz_exception_1.BizCode.UNAUTHORIZED);
        const phoneHash = (0, crypto_1.hmac)(phone, this.config.get('auth.jwtSecret'));
        let user = await this.users.findOne({ where: { phoneHash } });
        if (!user) {
            user = this.users.create({
                phone,
                phoneHash,
                username: null,
                nickname: `用户${phone.slice(-4)}`,
                roles: [constants_1.UserRole.CUSTOMER],
                status: constants_1.UserStatus.ACTIVE,
                inviteCode: (0, id_1.inviteCode)(),
            });
            await this.users.save(user);
        }
        user.lastLoginAt = new Date();
        await this.users.save(user);
        return this.sign(user);
    }
    async adminLogin(username, password) {
        const user = await this.users.findOne({ where: { username }, select: ['id', 'username', 'passwordHash', 'roles', 'status', 'nickname', 'avatar'] });
        if (!user || !user.passwordHash || !(0, crypto_1.verifyPassword)(password, user.passwordHash)) {
            throw new biz_exception_1.BizException('账号或密码错误', biz_exception_1.BizCode.UNAUTHORIZED);
        }
        if (user.status !== constants_1.UserStatus.ACTIVE) {
            throw new biz_exception_1.BizException('账号已停用，请联系管理员', biz_exception_1.BizCode.FORBIDDEN);
        }
        if (!user.roles.includes(constants_1.UserRole.ADMIN)) {
            throw new biz_exception_1.BizException('该账号无运营后台权限', biz_exception_1.BizCode.FORBIDDEN);
        }
        user.lastLoginAt = new Date();
        await this.users.save(user);
        return this.sign(user);
    }
    async bindPhone(userId, phone, code) {
        const devCode = this.config.get('auth.devSmsCode') ?? '123456';
        if (code !== devCode)
            throw new biz_exception_1.BizException('验证码错误或已过期', biz_exception_1.BizCode.UNAUTHORIZED);
        const phoneHash = (0, crypto_1.hmac)(phone, this.config.get('auth.jwtSecret'));
        const exists = await this.users.findOne({ where: { phoneHash } });
        if (exists && exists.id !== userId) {
            throw new biz_exception_1.BizException('该手机号已被其他账号绑定', biz_exception_1.BizCode.FORBIDDEN);
        }
        await this.users.update(userId, { phone, phoneHash });
        return { bound: true };
    }
    sign(user) {
        const payload = {
            sub: user.id,
            username: user.username ?? null,
            roles: user.roles,
        };
        return {
            accessToken: this.jwt.sign(payload),
            expiresIn: this.config.get('auth.jwtExpiresIn'),
            user: {
                id: user.id,
                nickname: user.nickname,
                avatar: user.avatar,
                roles: user.roles,
                hasPhone: !!user.phone,
            },
        };
    }
    hashPassword = crypto_1.hashPassword;
};
exports.AuthService = AuthService;
exports.AuthService = AuthService = AuthService_1 = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, typeorm_1.InjectRepository)(user_entity_1.User)),
    __metadata("design:paramtypes", [typeorm_2.Repository,
        jwt_1.JwtService,
        config_1.ConfigService])
], AuthService);
//# sourceMappingURL=auth.service.js.map