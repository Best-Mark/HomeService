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
var SiteService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.SiteService = void 0;
const common_1 = require("@nestjs/common");
const users_service_1 = require("../users/users.service");
const gen_seo_index_1 = require("../../scripts/gen-seo-index");
const self_heal_service_1 = require("./self-heal.service");
const site_config_1 = require("./site-config");
let SiteService = SiteService_1 = class SiteService {
    users;
    heal;
    logger = new common_1.Logger(SiteService_1.name);
    constructor(users, heal) {
        this.users = users;
        this.heal = heal;
    }
    async get() {
        return (0, site_config_1.normalizeSiteInfo)(await this.users.getConfig(site_config_1.SITE_CONFIG_KEY));
    }
    async publicConfig(key) {
        if (!site_config_1.PUBLIC_CONFIG_KEYS.has(key))
            return null;
        return this.get();
    }
    defaultInfo() {
        return { ...site_config_1.DEFAULT_SITE_INFO };
    }
    async save(dto) {
        const value = (0, site_config_1.sanitizeSiteInfo)(dto);
        await this.users.setConfig(site_config_1.SITE_CONFIG_KEY, JSON.stringify(value));
        setImmediate(() => {
            (0, gen_seo_index_1.bakeSeoIndex)()
                .then((r) => this.heal.log('success', '网站配置已保存并烘焙 SEO', JSON.stringify(r), 'site'))
                .catch((e) => {
                const message = `SEO 烘焙失败：${e.message}`;
                this.logger.warn(message);
                void this.heal.log('warning', message.slice(0, 255), null, 'site');
            });
        });
        return value;
    }
};
exports.SiteService = SiteService;
exports.SiteService = SiteService = SiteService_1 = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [users_service_1.UsersService,
        self_heal_service_1.SelfHealService])
], SiteService);
//# sourceMappingURL=site.service.js.map