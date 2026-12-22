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
var BootstrapService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.BootstrapService = void 0;
const common_1 = require("@nestjs/common");
const self_heal_service_1 = require("../modules/system/self-heal.service");
const gen_seo_index_1 = require("../scripts/gen-seo-index");
let BootstrapService = BootstrapService_1 = class BootstrapService {
    heal;
    logger = new common_1.Logger(BootstrapService_1.name);
    constructor(heal) {
        this.heal = heal;
    }
    async onApplicationBootstrap() {
        try {
            const result = await this.heal.heal('startup');
            const fixed = result.checks.filter((c) => c.status === 'fixed').length;
            const failed = result.checks.filter((c) => c.status === 'failed');
            if (failed.length) {
                this.logger.warn(`启动自愈部分失败：${failed.map((f) => `${f.name}(${f.detail})`).join('；')}`);
            }
            else {
                this.logger.log(`启动自愈完成：${fixed} 项修复，${result.checks.length} 项检查通过`);
            }
            setImmediate(() => {
                (0, gen_seo_index_1.bakeSeoIndex)()
                    .then((r) => { if (r.ok)
                    this.logger.log(`SEO 已烘焙：${r.title}`); })
                    .catch((e) => this.logger.warn(`SEO 烘焙失败：${e.message}`));
            });
        }
        catch (e) {
            this.logger.error(`启动自愈异常：${e.message}`, e.stack);
        }
    }
};
exports.BootstrapService = BootstrapService;
exports.BootstrapService = BootstrapService = BootstrapService_1 = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [self_heal_service_1.SelfHealService])
], BootstrapService);
//# sourceMappingURL=bootstrap.service.js.map