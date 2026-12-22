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
const site_config_1 = require("../system/site-config");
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
    async meta() {
        return {
            userRoles: constants_1.UserRole,
            userStatus: constants_1.UserStatus,
            workerStatus: constants_1.WorkerStatus,
            orderType: constants_1.OrderType,
            orderStatus: constants_1.OrderStatus,
            orderStatusLabel: constants_1.ORDER_STATUS_LABEL,
            settlementStatus: constants_1.SettlementStatus,
            settlementStatusLabel: constants_1.SETTLEMENT_STATUS_LABEL,
            serviceTypes: await this.serviceTypes(),
        };
    }
    async serviceTypes() {
        const list = await this.managedServiceTypes();
        return list
            .filter((item) => item.enabled)
            .map(({ key, name, icon, desc, group }) => ({ key, name, icon, desc, group }));
    }
    async managedServiceTypes() {
        const raw = await this.getConfig('service_types');
        let source = [];
        if (raw) {
            try {
                const parsed = JSON.parse(raw);
                if (Array.isArray(parsed))
                    source = parsed;
            }
            catch {
                source = [];
            }
        }
        if (!source.length)
            return (0, constants_1.seedServiceTypes)();
        const seen = new Set();
        const list = source
            .filter((item) => item && typeof item === 'object')
            .map((item, index) => ({
            key: String(item.key ?? item.name ?? '').trim(),
            name: String(item.name ?? item.key ?? '').trim(),
            icon: String(item.icon ?? '').trim(),
            desc: String(item.desc ?? '').trim(),
            group: String(item.group ?? '其他服务').trim() || '其他服务',
            enabled: item.enabled !== false,
            sort: Number.isFinite(Number(item.sort)) ? Number(item.sort) : index + 1,
        }))
            .filter((item) => {
            if (!item.key || !item.name || seen.has(item.key))
                return false;
            seen.add(item.key);
            return true;
        })
            .sort((a, b) => a.sort - b.sort);
        return list.length ? list : (0, constants_1.seedServiceTypes)();
    }
    async saveManagedServiceTypes(items) {
        const list = (items || []).map((item, index) => ({
            key: String(item.key ?? '').trim(),
            name: String(item.name ?? '').trim(),
            icon: String(item.icon ?? '').trim(),
            desc: String(item.desc ?? '').trim(),
            group: String(item.group ?? '其他服务').trim() || '其他服务',
            enabled: item.enabled !== false,
            sort: Number.isFinite(Number(item.sort)) ? Number(item.sort) : index + 1,
        }));
        if (!list.length)
            throw new biz_exception_1.BizException('至少保留一个服务分类');
        if (list.some((item) => !item.key))
            throw new biz_exception_1.BizException('分类标识不能为空');
        if (new Set(list.map((item) => item.key)).size !== list.length) {
            throw new biz_exception_1.BizException('分类标识不能重复');
        }
        if (!list.some((item) => item.enabled))
            throw new biz_exception_1.BizException('至少启用一个服务分类');
        await this.setConfig('service_types', JSON.stringify(list));
        return { total: list.length, enabled: list.filter((item) => item.enabled).length };
    }
    async assertServiceType(value) {
        const name = String(value ?? '').trim();
        const allowed = await this.serviceTypes();
        if (!allowed.some((item) => item.key === name)) {
            throw new biz_exception_1.BizException('不支持的服务类型，请从列表中选择');
        }
        return name;
    }
    async institutions() {
        const rows = await this.users
            .createQueryBuilder('u')
            .select(['u.id', 'u.nickname', 'u.phone', 'u.username', 'u.status'])
            .where('u.roles LIKE :role', { role: '%institution%' })
            .orderBy('u.id', 'DESC')
            .getMany();
        return rows.map((u) => ({
            id: u.id,
            nickname: u.nickname,
            username: u.username,
            phone: u.phone ? u.phone.replace(/^(\d{3})\d{4}(\d{4})$/, '$1****$2') : null,
            status: u.status,
        }));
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
            {
                key: 'service_types',
                value: JSON.stringify((0, constants_1.seedServiceTypes)()),
                description: '服务类型目录（后台管理启停/排序，客户发布/师傅推广/C端展示共用）',
            },
            { key: 'max_concurrent_orders', value: '5', description: '师傅同时进行中订单上限（防囤单）' },
            { key: 'retention_days', value: '30', description: '商单质保金冻结天数' },
            { key: 'insurance_enabled', value: 'true', description: '商单强制投保开关' },
            { key: 'leader_commission_rate', value: '8', description: '领班管理提成比例 %' },
            { key: 'site_info', value: JSON.stringify(site_config_1.DEFAULT_SITE_INFO), description: '网站管理：LOGO/标题/关键词/简介（SEO）' },
            { key: 'withdraw_min_amount', value: '10', description: '师傅单笔最低提现金额（元）' },
            { key: 'withdraw_daily_limit', value: '3', description: '师傅每日提现次数上限' },
            { key: 'order_auto_confirm_hours', value: '24', description: '待验收订单超时自动确认（小时）' },
            { key: 'lead_ttl_hours', value: '72', description: '发布需求默认有效期（小时），到期未接单自动下架' },
            { key: 'direct_confirm_hours', value: '2', description: '指定师傅确认订单超时（小时），超时转用户决策' },
            { key: 'direct_decision_hours', value: '2', description: '指定单被拒/超时后用户决策超时（小时），不选则自动取消退款' },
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