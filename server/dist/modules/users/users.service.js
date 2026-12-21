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
Object.defineProperty(exports, "__esModule", { value: true });
exports.UsersService = void 0;
const common_1 = require("@nestjs/common");
const config_1 = require("@nestjs/config");
const typeorm_1 = require("@nestjs/typeorm");
const typeorm_2 = require("typeorm");
const constants_1 = require("../../common/constants");
const biz_exception_1 = require("../../common/responses/biz.exception");
const crypto_1 = require("../../common/utils/crypto");
const id_1 = require("../../common/utils/id");
const system_config_entity_1 = require("./entities/system-config.entity");
const user_entity_1 = require("./entities/user.entity");
let UsersService = class UsersService {
    users;
    configs;
    config;
    constructor(users, configs, config) {
        this.users = users;
        this.configs = configs;
        this.config = config;
    }
    async me(userId) {
        const user = await this.users.findOne({ where: { id: userId } });
        if (!user)
            throw new biz_exception_1.BizException('用户不存在', biz_exception_1.BizCode.NOT_FOUND);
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
    async updateProfile(userId, patch) {
        const user = await this.users.findOne({ where: { id: userId } });
        if (!user)
            throw new biz_exception_1.BizException('用户不存在', biz_exception_1.BizCode.NOT_FOUND);
        if (patch.nickname !== undefined)
            user.nickname = patch.nickname.slice(0, 32);
        if (patch.avatar !== undefined)
            user.avatar = patch.avatar;
        await this.users.save(user);
        return this.me(userId);
    }
    async applyRole(userId, role, extra) {
        if (![constants_1.UserRole.COMPANY, constants_1.UserRole.INSTITUTION, constants_1.UserRole.LEADER].includes(role)) {
            throw new biz_exception_1.BizException('不支持申请该角色', biz_exception_1.BizCode.FORBIDDEN);
        }
        const user = await this.users.findOne({ where: { id: userId } });
        if (!user)
            throw new biz_exception_1.BizException('用户不存在', biz_exception_1.BizCode.NOT_FOUND);
        if (user.roles.includes(role))
            throw new biz_exception_1.BizException('已拥有该角色', biz_exception_1.BizCode.FORBIDDEN);
        user.roles.push(role);
        await this.users.save(user);
        return { roles: user.roles, companyName: extra.companyName ?? null };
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
    meta() {
        return {
            userRoles: constants_1.UserRole,
            userStatus: constants_1.UserStatus,
            workerStatus: constants_1.WorkerStatus,
            orderType: constants_1.OrderType,
            orderStatus: constants_1.OrderStatus,
            orderStatusLabel: constants_1.ORDER_STATUS_LABEL,
        };
    }
    async ensureAdmin() {
        const username = this.config.get('auth.adminDefaultUsername');
        const password = this.config.get('auth.adminDefaultPassword');
        const existing = await this.users.findOne({ where: { username } });
        if (existing)
            return;
        const admin = this.users.create({
            username,
            passwordHash: (0, crypto_1.hashPassword)(password),
            nickname: '平台运营',
            roles: [constants_1.UserRole.ADMIN],
            status: constants_1.UserStatus.ACTIVE,
            inviteCode: (0, id_1.inviteCode)(),
        });
        await this.users.save(admin);
    }
    async ensureSeedConfigs() {
        const seeds = [
            { key: 'commission_rate', value: '10', description: '平台佣金比例 %' },
            { key: 'lbs_fence_radius_m', value: '200', description: '上门签到围栏半径（米）' },
            { key: 'lbs_default_radius_m', value: '5000', description: '抢单大厅默认距离筛选（米）' },
            { key: 'max_concurrent_orders', value: '5', description: '师傅同时进行中订单上限（防囤单）' },
            { key: 'retention_days', value: '30', description: '商单质保金冻结天数' },
            { key: 'insurance_enabled', value: 'true', description: '商单强制投保开关' },
            { key: 'leader_commission_rate', value: '8', description: '领班管理提成比例 %' },
        ];
        for (const seed of seeds) {
            const exists = await this.configs.findOne({ where: { key: seed.key } });
            if (!exists)
                await this.configs.save(this.configs.create(seed));
        }
    }
    async getConfig(key, fallback) {
        const row = await this.configs.findOne({ where: { key } });
        return row?.value ?? fallback ?? null;
    }
    async setConfig(key, value) {
        const row = await this.configs.findOne({ where: { key } });
        if (row) {
            row.value = value;
            await this.configs.save(row);
        }
        else {
            await this.configs.save(this.configs.create({ key, value }));
        }
        return { key, value };
    }
};
exports.UsersService = UsersService;
exports.UsersService = UsersService = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, typeorm_1.InjectRepository)(user_entity_1.User)),
    __param(1, (0, typeorm_1.InjectRepository)(system_config_entity_1.SystemConfig)),
    __metadata("design:paramtypes", [typeorm_2.Repository,
        typeorm_2.Repository,
        config_1.ConfigService])
], UsersService);
//# sourceMappingURL=users.service.js.map