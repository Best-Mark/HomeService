import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createHash, createHmac, randomBytes, timingSafeEqual } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { request as httpsRequest } from 'node:https';
import { BizException, BizCode } from '../../common/responses/biz.exception';

export type IdentitySide = 'front' | 'back';

export interface IdentityOcrResult {
  name: string;
  idCard: string;
  message: string;
}

/**
 * 实名辅助：证件照私密存储 + 腾讯云身份证 OCR 预填。
 *
 * 硬约束：
 *  1. 证件照写入独立私有目录，绝不放进 /uploads 公开静态路径，也不对外提供读取端点。
 *  2. token 自带归属签名（userId.side.nonce.signature），服务端按当前登录用户校验，
 *     猜不出、冒用不了；照片落盘用 token 做文件名，无原始文件名注入。
 *  3. OCR 只做预填，最终实名仍由用户确认后走 verifyIdentity 校验格式/唯一性/证书姓名。
 *  4. 密钥未配置或外部调用失败一律明确提示手工填写，绝不阻塞主流程。
 */
@Injectable()
export class IdentityAssistService {
  private readonly logger = new Logger(IdentityAssistService.name);
  private readonly secret: string;
  private readonly photoDir: string;

  constructor(private readonly config: ConfigService) {
    this.secret = this.config.get<string>('auth.jwtSecret') ?? '';
    const configured = this.config.get<string>('identity.photoDir');
    this.photoDir = resolve(configured && configured.trim() ? configured : './data/identity-photos');
  }

  private sha256(value: string | Buffer): string {
    return createHash('sha256').update(value).digest('hex');
  }

  private hmac(key: string | Buffer, value: string): Buffer {
    return createHmac('sha256', key).update(value).digest();
  }

  /** 签发不可猜测、自带归属签名的 token。 */
  private signToken(userId: number, side: IdentitySide): string {
    const nonce = randomBytes(12).toString('hex');
    const payload = `${userId}.${side}.${nonce}`;
    const sig = this.hmac(this.secret, payload).toString('hex').slice(0, 32);
    return `${payload}.${sig}`;
  }

  /** 校验 token 归属：非本人 / 非本用途 / 篡改一律拒绝。 */
  private verifyToken(userId: number, token: string, side: IdentitySide): boolean {
    const parts = String(token || '').split('.');
    if (parts.length !== 4) return false;
    const [uid, tokenSide, nonce, sig] = parts;
    if (Number(uid) !== userId || tokenSide !== side || !/^[0-9a-f]{24}$/.test(nonce)) return false;
    const expected = this.hmac(this.secret, `${uid}.${tokenSide}.${nonce}`).toString('hex').slice(0, 32);
    return sig.length === expected.length && timingSafeEqual(Buffer.from(sig), Buffer.from(expected));
  }

  private photoPath(token: string, ext: string): string {
    return join(this.photoDir, `${token}${ext}`);
  }

  /** 保存证件照到私有目录，只回 token，不回任何可公开访问的 URL。 */
  savePhoto(
    userId: number,
    side: IdentitySide,
    buffer: Buffer,
    mimetype: string,
  ): { token: string; side: IdentitySide; size: number } {
    const ext = mimetype === 'image/png' ? '.png' : '.jpg';
    const token = this.signToken(userId, side);
    mkdirSync(this.photoDir, { recursive: true });
    writeFileSync(this.photoPath(token, ext), buffer, { mode: 0o600 });
    return { token, side, size: buffer.length };
  }

  /** 仅服务端内部读取：归属校验通过才返回文件内容。 */
  readPhoto(userId: number, token: string, side: IdentitySide): { buffer: Buffer; mimetype: string } {
    if (!this.verifyToken(userId, token, side)) {
      throw new BizException('证件照无效或已失效，请重新上传', BizCode.FORBIDDEN);
    }
    for (const [ext, mimetype] of [
      ['.jpg', 'image/jpeg'],
      ['.png', 'image/png'],
    ]) {
      const path = this.photoPath(token, ext);
      if (existsSync(path)) return { buffer: readFileSync(path), mimetype };
    }
    throw new BizException('证件照不存在，请重新上传', BizCode.NOT_FOUND);
  }

  /**
   * 腾讯云 IDCardOCR（TC3-HMAC-SHA256 签名，不引入 SDK）。
   * 密钥未配置 → 明确提示手工填写；外部调用失败 → 记录日志并明确提示，均不抛裸异常。
   */
  async recognize(userId: number, token: string, side: IdentitySide): Promise<IdentityOcrResult> {
    const { buffer } = this.readPhoto(userId, token, side);
    const secretId = this.config.get<string>('ocr.secretId') ?? '';
    const secretKey = this.config.get<string>('ocr.secretKey') ?? '';
    if (!secretId.trim() || !secretKey.trim()) {
      return { name: '', idCard: '', message: 'OCR 识别尚未启用，请手工填写姓名与身份证号' };
    }

    const region = this.config.get<string>('ocr.region')?.trim() || 'ap-guangzhou';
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
    const authorization =
      `TC3-HMAC-SHA256 Credential=${secretId}/${credentialScope}, ` +
      `SignedHeaders=${signedHeaders}, Signature=${signature}`;

    const raw = await new Promise<string>((resolvePromise, rejectPromise) => {
      const req = httpsRequest(
        {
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
        },
        (res) => {
          let data = '';
          res.setEncoding('utf8');
          res.on('data', (chunk: string) => {
            data += chunk;
          });
          res.on('end', () => resolvePromise(data));
        },
      );
      // 外部调用必须有超时兜底，绝不悬挂主流程。
      req.setTimeout(10000, () => req.destroy(new Error('OCR 服务响应超时')));
      req.on('error', rejectPromise);
      req.write(payload);
      req.end();
    }).catch((e: Error) => {
      this.logger.warn(`身份证 OCR 调用失败：${e.message}`);
      return '';
    });

    if (!raw) return { name: '', idCard: '', message: 'OCR 识别暂时不可用，请手工填写姓名与身份证号' };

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
    } catch {
      this.logger.warn('身份证 OCR 返回内容无法解析');
      return { name: '', idCard: '', message: 'OCR 识别结果异常，请手工填写姓名与身份证号' };
    }
  }
}
