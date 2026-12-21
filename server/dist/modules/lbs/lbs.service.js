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
var LbsService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.LbsService = void 0;
const common_1 = require("@nestjs/common");
const config_1 = require("@nestjs/config");
const biz_exception_1 = require("../../common/responses/biz.exception");
const users_service_1 = require("../users/users.service");
const geo_1 = require("./utils/geo");
let LbsService = LbsService_1 = class LbsService {
    config;
    users;
    logger = new common_1.Logger(LbsService_1.name);
    constructor(config, users) {
        this.config = config;
        this.users = users;
    }
    async geocode(address) {
        const key = this.config.get('map.key');
        if (!key) {
            throw new biz_exception_1.BizException('服务端尚未配置地图密钥（TENCENT_MAP_KEY）', biz_exception_1.BizCode.FORBIDDEN);
        }
        const url = `https://apis.map.qq.com/ws/geocoder/v1/?address=${encodeURIComponent(address)}` +
            `&key=${encodeURIComponent(key)}`;
        try {
            const res = await fetch(url, { signal: AbortSignal.timeout(8000) });
            const data = await res.json();
            if (data.status !== 0 || !data.result?.location) {
                throw new biz_exception_1.BizException(`地址解析失败：${data.message ?? '未找到该地址'}`, biz_exception_1.BizCode.OUT_OF_RANGE);
            }
            return data.result.location;
        }
        catch (e) {
            if (e instanceof biz_exception_1.BizException)
                throw e;
            this.logger.warn(`地址解析请求失败: ${e.message}`);
            throw new biz_exception_1.BizException('地址解析服务暂时不可用，请稍后重试', biz_exception_1.BizCode.OUT_OF_RANGE);
        }
    }
    distance(from, to) {
        const meters = (0, geo_1.haversine)(from.lat, from.lng, to.lat, to.lng);
        return {
            meters: Math.round(meters),
            text: (0, geo_1.formatDistance)(meters),
            etaMinutes: (0, geo_1.estimateEtaMinutes)(meters),
        };
    }
    async checkFence(current, target, radiusMeters) {
        const configured = await this.users.getConfig('lbs_fence_radius_m', '200');
        const radius = radiusMeters ?? Number(configured ?? 200);
        const meters = Math.round((0, geo_1.haversine)(current.lat, current.lng, target.lat, target.lng));
        if (meters > radius) {
            throw new biz_exception_1.BizException(`距离服务地址 ${(0, geo_1.formatDistance)(meters)}，需在 ${radius}m 范围内签到`, biz_exception_1.BizCode.OUT_OF_RANGE);
        }
        return { ok: true, meters, radius };
    }
    gridsFor(lat, lng, precision = 7) {
        const hash = (0, geo_1.geoHash)(lat, lng, precision);
        return { center: hash, candidates: [hash] };
    }
};
exports.LbsService = LbsService;
exports.LbsService = LbsService = LbsService_1 = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [config_1.ConfigService,
        users_service_1.UsersService])
], LbsService);
//# sourceMappingURL=lbs.service.js.map