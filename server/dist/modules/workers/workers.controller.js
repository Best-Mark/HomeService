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
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.WorkersController = void 0;
const common_1 = require("@nestjs/common");
const platform_express_1 = require("@nestjs/platform-express");
const swagger_1 = require("@nestjs/swagger");
const multer_1 = __importDefault(require("multer"));
const worker_dto_1 = require("./dto/worker.dto");
const workers_service_1 = require("./workers.service");
let WorkersController = class WorkersController {
    workers;
    constructor(workers) {
        this.workers = workers;
    }
    register(req, dto) {
        return this.workers.register(req.user.id, dto);
    }
    me(req) {
        return this.workers.me(req.user.id);
    }
    claim(req, dto) {
        return this.workers.claimCertificate(req.user.id, dto);
    }
    uploadIdentityPhoto(req, q, file) {
        return this.workers.uploadIdentityPhoto(req.user.id, q.side, file);
    }
    recognizeIdentity(req, dto) {
        return this.workers.recognizeIdentity(req.user.id, dto.token, dto.side);
    }
    verifyIdentity(req, dto) {
        return this.workers.verifyIdentity(req.user.id, dto);
    }
    update(req, dto) {
        return this.workers.updateProfile(req.user.id, dto);
    }
    setStatus(req, dto) {
        return this.workers.setStatus(req.user.id, dto.status);
    }
    reportLocation(req, dto) {
        return this.workers.reportLocation(req.user.id, dto.lat, dto.lng);
    }
    nearby(q) {
        return this.workers.findNearby(q.lat, q.lng, q.radius, q.skill);
    }
    favorite(req, workerId) {
        return this.workers.favorite(req.user.id, Number(workerId));
    }
    unfavorite(req, workerId) {
        return this.workers.unfavorite(req.user.id, Number(workerId));
    }
    myFavorites(req) {
        return this.workers.myFavorites(req.user.id);
    }
    favoriteStatus(req, workerId) {
        return this.workers.favoriteStatus(req.user.id, Number(workerId));
    }
    fansCount(workerId) {
        return this.workers.fansCount(Number(workerId));
    }
};
exports.WorkersController = WorkersController;
__decorate([
    (0, common_1.Post)('register'),
    (0, swagger_1.ApiOperation)({ summary: '持证注册（校验证书码并核销）' }),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, worker_dto_1.RegisterWorkerDto]),
    __metadata("design:returntype", void 0)
], WorkersController.prototype, "register", null);
__decorate([
    (0, common_1.Get)('me'),
    (0, swagger_1.ApiOperation)({ summary: '我的师傅档案' }),
    __param(0, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", void 0)
], WorkersController.prototype, "me", null);
__decorate([
    (0, common_1.Post)('certificates/claim'),
    (0, swagger_1.ApiOperation)({ summary: '追加技能：用新结业证书码核销并并入档案技能' }),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, worker_dto_1.ClaimCertificateDto]),
    __metadata("design:returntype", void 0)
], WorkersController.prototype, "claim", null);
__decorate([
    (0, common_1.Post)('identity/photos'),
    (0, swagger_1.ApiOperation)({ summary: '上传实名证件照（私有目录，只回 token，不公开访问）' }),
    (0, common_1.UseInterceptors)((0, platform_express_1.FileInterceptor)('file', {
        storage: multer_1.default.memoryStorage(),
        limits: { fileSize: 5 * 1024 * 1024 },
        fileFilter: (_req, file, cb) => {
            cb(null, /^image\/(png|jpe?g)$/.test(file.mimetype));
        },
    })),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Query)()),
    __param(2, (0, common_1.UploadedFile)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, worker_dto_1.IdentityPhotoQuery, Object]),
    __metadata("design:returntype", void 0)
], WorkersController.prototype, "uploadIdentityPhoto", null);
__decorate([
    (0, common_1.Post)('identity/ocr'),
    (0, swagger_1.ApiOperation)({ summary: '证件照 OCR 预填（未配置/失败时明确提示手工填写）' }),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, worker_dto_1.IdentityOcrDto]),
    __metadata("design:returntype", void 0)
], WorkersController.prototype, "recognizeIdentity", null);
__decorate([
    (0, common_1.Post)('identity/verify'),
    (0, swagger_1.ApiOperation)({ summary: '个人中心分步实名：确认后提交（身份证唯一性 + 证书姓名校验）' }),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, worker_dto_1.VerifyIdentityDto]),
    __metadata("design:returntype", void 0)
], WorkersController.prototype, "verifyIdentity", null);
__decorate([
    (0, common_1.Put)('me'),
    (0, swagger_1.ApiOperation)({ summary: '更新擅长技能/服务区域' }),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, worker_dto_1.UpdateWorkerDto]),
    __metadata("design:returntype", void 0)
], WorkersController.prototype, "update", null);
__decorate([
    (0, common_1.Put)('status'),
    (0, swagger_1.ApiOperation)({ summary: '接单中 / 休息中 开关' }),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, worker_dto_1.WorkerStatusDto]),
    __metadata("design:returntype", void 0)
], WorkersController.prototype, "setStatus", null);
__decorate([
    (0, common_1.Post)('location'),
    (0, swagger_1.ApiOperation)({ summary: '上报实时位置（轨迹/网格调度）' }),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, worker_dto_1.LocationDto]),
    __metadata("design:returntype", void 0)
], WorkersController.prototype, "reportLocation", null);
__decorate([
    (0, common_1.Get)('nearby'),
    (0, swagger_1.ApiOperation)({ summary: '附近可接单师傅（地图找人/调度用）' }),
    __param(0, (0, common_1.Query)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [worker_dto_1.NearbyQuery]),
    __metadata("design:returntype", void 0)
], WorkersController.prototype, "nearby", null);
__decorate([
    (0, common_1.Post)('favorites/:workerId'),
    (0, swagger_1.ApiOperation)({ summary: '关注师傅（幂等）' }),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Param)('workerId')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Number]),
    __metadata("design:returntype", void 0)
], WorkersController.prototype, "favorite", null);
__decorate([
    (0, common_1.Delete)('favorites/:workerId'),
    (0, swagger_1.ApiOperation)({ summary: '取消关注师傅（幂等）' }),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Param)('workerId')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Number]),
    __metadata("design:returntype", void 0)
], WorkersController.prototype, "unfavorite", null);
__decorate([
    (0, common_1.Get)('favorites/mine'),
    (0, swagger_1.ApiOperation)({ summary: '我关注的师傅列表（仅本人可见）' }),
    __param(0, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", void 0)
], WorkersController.prototype, "myFavorites", null);
__decorate([
    (0, common_1.Get)('favorites/:workerId/status'),
    (0, swagger_1.ApiOperation)({ summary: '是否已关注 + 师傅粉丝数' }),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Param)('workerId')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Number]),
    __metadata("design:returntype", void 0)
], WorkersController.prototype, "favoriteStatus", null);
__decorate([
    (0, common_1.Get)('favorites/:workerId/fans'),
    (0, swagger_1.ApiOperation)({ summary: '师傅粉丝数（公开数字）' }),
    __param(0, (0, common_1.Param)('workerId')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Number]),
    __metadata("design:returntype", void 0)
], WorkersController.prototype, "fansCount", null);
exports.WorkersController = WorkersController = __decorate([
    (0, swagger_1.ApiTags)('师傅工作台'),
    (0, common_1.Controller)('workers'),
    __metadata("design:paramtypes", [workers_service_1.WorkersService])
], WorkersController);
//# sourceMappingURL=workers.controller.js.map