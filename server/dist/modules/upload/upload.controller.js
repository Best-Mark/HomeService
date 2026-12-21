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
exports.UploadController = void 0;
const common_1 = require("@nestjs/common");
const platform_express_1 = require("@nestjs/platform-express");
const swagger_1 = require("@nestjs/swagger");
const multer_1 = __importDefault(require("multer"));
const node_path_1 = require("node:path");
const node_crypto_1 = require("node:crypto");
const config_1 = require("@nestjs/config");
const node_fs_1 = require("node:fs");
let UploadController = class UploadController {
    config;
    constructor(config) {
        this.config = config;
    }
    upload(file) {
        if (!file)
            return { url: null, error: '仅支持 png/jpg/webp/gif 且 ≤5MB' };
        const configuredDir = this.config.get('oss.localDir');
        const dir = (0, node_path_1.resolve)(typeof configuredDir === 'string' && configuredDir ? configuredDir : './uploads');
        (0, node_fs_1.mkdirSync)(dir, { recursive: true });
        const ext = (0, node_path_1.extname)(file.originalname).toLowerCase() || '.png';
        const filename = `${Date.now()}-${(0, node_crypto_1.randomBytes)(6).toString('hex')}${ext}`;
        (0, node_fs_1.writeFileSync)((0, node_path_1.join)(dir, filename), file.buffer);
        const configuredBase = this.config.get('oss.publicBaseUrl');
        const base = typeof configuredBase === 'string' && configuredBase ? configuredBase : '/static';
        return { url: `${base}/${filename}`, filename, size: file.buffer.length };
    }
};
exports.UploadController = UploadController;
__decorate([
    (0, common_1.Post)('image'),
    (0, common_1.UseInterceptors)((0, platform_express_1.FileInterceptor)('file', {
        storage: multer_1.default.memoryStorage(),
        limits: { fileSize: 5 * 1024 * 1024 },
        fileFilter: (_req, file, cb) => {
            cb(null, /image\/(png|jpe?g|webp|gif)/.test(file.mimetype));
        },
    })),
    (0, swagger_1.ApiOperation)({ summary: '图片上传（本地存储；生产切 OSS/COS）' }),
    __param(0, (0, common_1.UploadedFile)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", void 0)
], UploadController.prototype, "upload", null);
exports.UploadController = UploadController = __decorate([
    (0, swagger_1.ApiTags)('上传'),
    (0, common_1.Controller)('upload'),
    __metadata("design:paramtypes", [config_1.ConfigService])
], UploadController);
//# sourceMappingURL=upload.controller.js.map