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
var IdentityAssistService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.IdentityAssistService = void 0;
const common_1 = require("@nestjs/common");
const config_1 = require("@nestjs/config");
const node_crypto_1 = require("node:crypto");
const node_fs_1 = require("node:fs");
const node_path_1 = require("node:path");
const node_https_1 = require("node:https");
const biz_exception_1 = require("../../common/responses/biz.exception");
let IdentityAssistService = IdentityAssistService_1 = class IdentityAssistService {
    config;
    logger = new common_1.Logger(IdentityAssistService_1.name);
    secret;
    photoDir;
    constructor(config) {
        this.config = config;
        this.secret = this.config.get('auth.jwtSecret') ?? '';
        const configured = this.config.get('identity.photoDir');
        this.photoDir = (0, node_path_1.resolve)(configured && configured.trim() ? configured : './data/identity-photos');
    }
    sha256(value) {
        return (0, node_crypto_1.createHash)('sha256').update(value).digest('hex');
    }
    hmac(key, value) {
        return (0, node_crypto_1.createHmac)('sha256', key).update(value).digest();
    }
    signToken(userId, side) {
        const nonce = (0, node_crypto_1.randomBytes)(12).toString('hex');
        const payload = `${userId}.${side}.${nonce}`;
        const sig = this.hmac(this.secret, payload).toString('hex').slice(0, 32);
        return `${payload}.${sig}`;
    }
    verifyToken(userId, token, side) {
        const parts = String(token || '').split('.');
        if (parts.length !== 4)
            return false;
        const [uid, tokenSide, nonce, sig] = parts;
        if (Number(uid) !== userId || tokenSide !== side || !/^[0-9a-f]{24}$/.test(nonce))
            return false;
        const expected = this.hmac(this.secret, `${uid}.${tokenSide}.${nonce}`).toString('hex').slice(0, 32);
        return sig.length === expected.length && (0, node_crypto_1.timingSafeEqual)(Buffer.from(sig), Buffer.from(expected));
    }
    photoPath(token, ext) {
        return (0, node_path_1.join)(this.photoDir, `${token}${ext}`);
    }
    savePhoto(userId, side, buffer, mimetype) {
        const ext = mimetype === 'image/png' ? '.png' : '.jpg';
        const token = this.signToken(userId, side);
        (0, node_fs_1.mkdirSync)(this.photoDir, { recursive: true });
        (0, node_fs_1.writeFileSync)(this.photoPath(token, ext), buffer, { mode: 0o600 });
        return { token, side, size: buffer.length };
    }
    readPhoto(userId, token, side) {
        if (!this.verifyToken(userId, token, side)) {
            throw new biz_exception_1.BizException('证件照无效或已失效，请重新上传', biz_exception_1.BizCode.FORBIDDEN);
        }
        for (const [ext, mimetype] of [
            ['.jpg', 'image/jpeg'],
            ['.png', 'image/png'],
        ]) {
            const path = this.photoPath(token, ext);
            if ((0, node_fs_1.existsSync)(path))
                return { buffer: (0, node_fs_1.readFileSync)(path), mimetype };
        }
        throw new biz_exception_1.BizException('证件照不存在，请重新上传', biz_exception_1.BizCode.NOT_FOUND);
    }
    async recognize(userId, token, side) {
        const { buffer } = this.readPhoto(userId, token, side);
        const secretId = this.config.get('ocr.secretId') ?? '';
        const secretKey = this.config.get('ocr.secretKey') ?? '';
        if (!secretId.trim() || !secretKey.trim()) {
            return { name: '', idCard: '', message: 'OCR 识别尚未启用，请手工填写姓名与身份证号' };
        }
        const region = this.config.get('ocr.region')?.trim() || 'ap-guangzhou';
        const timestamp = Math.floor(Date.now() / 1000);
        const date = new Date(timestamp * 1000).toISOString().slice(0, 10);
        const service = 'ocr';
        const host = 'ocr.tencentcloudapi.com';
        const action = 'IDCardOCR';
        const version = '2018-03-01';
        const payload = JSON.stringify({
            ImageBase64: buffer.toString('base64'),
            ...(side === 'back' ? { Config: { CropIdCard: false, CropPortrait: false } } : {}),
        });
        const canonicalHeaders = `content-type:application/json; charset=utf-8\nhost:${host}\n`;
        const signedHeaders = 'content-type;host';
        const canonicalRequest = [
            'POST',
            '/',
            '',
            canonicalHeaders,
            signedHeaders,
            this.sha256(payload),
        ].join('\n');
        const credentialScope = `${date}/${service}/tc3_request`;
        const stringToSign = [
            'TC3-HMAC-SHA256',
            String(timestamp),
            credentialScope,
            this.sha256(canonicalRequest),
        ].join('\n');
        const secretDate = this.hmac(`TC3${secretKey}`, date);
        const secretService = this.hmac(secretDate, service);
        const secretSigning = this.hmac(secretService, 'tc3_request');
        const signature = this.hmac(secretSigning, stringToSign).toString('hex');
        const authorization = `TC3-HMAC-SHA256 Credential=${secretId}/${credentialScope}, ` +
            `SignedHeaders=${signedHeaders}, Signature=${signature}`;
        const raw = await new Promise((resolvePromise, rejectPromise) => {
            const req = (0, node_https_1.request)({
                hostname: host,
                method: 'POST',
                path: '/',
                headers: {
                    Authorization: authorization,
                    'Content-Type': 'application/json; charset=utf-8',
                    Host: host,
                    'X-TC-Action': action,
                    'X-TC-Timestamp': String(timestamp),
                    'X-TC-Version': version,
                    'X-TC-Region': region,
                    'Content-Length': Buffer.byteLength(payload),
                },
            }, (res) => {
                let data = '';
                res.setEncoding('utf8');
                res.on('data', (chunk) => {
                    data += chunk;
                });
                res.on('end', () => resolvePromise(data));
            });
            req.setTimeout(10000, () => req.destroy(new Error('OCR 服务响应超时')));
            req.on('error', rejectPromise);
            req.write(payload);
            req.end();
        }).catch((e) => {
            this.logger.warn(`身份证 OCR 调用失败：${e.message}`);
            return '';
        });
        if (!raw)
            return { name: '', idCard: '', message: 'OCR 识别暂时不可用，请手工填写姓名与身份证号' };
        try {
            const response = JSON.parse(raw)?.Response ?? {};
            if (response.Error) {
                this.logger.warn(`身份证 OCR 返回错误：${response.Error.Message || response.Error.Code}`);
                return { name: '', idCard: '', message: 'OCR 未能识别，请手工填写姓名与身份证号' };
            }
            const name = String(response.Name ?? '').trim();
            const idCard = String(response.IdNum ?? '').trim().toUpperCase();
            if (!name && !idCard) {
                return { name: '', idCard: '', message: 'OCR 未能识别，请手工填写姓名与身份证号' };
            }
            return { name, idCard, message: '' };
        }
        catch {
            this.logger.warn('身份证 OCR 返回内容无法解析');
            return { name: '', idCard: '', message: 'OCR 识别结果异常，请手工填写姓名与身份证号' };
        }
    }
};
exports.IdentityAssistService = IdentityAssistService;
exports.IdentityAssistService = IdentityAssistService = IdentityAssistService_1 = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [config_1.ConfigService])
], IdentityAssistService);
//# sourceMappingURL=identity-assist.service.js.map