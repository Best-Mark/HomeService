import { createCipheriv, createDecipheriv, createHash, randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';

/** 密码存储：scrypt + 随机盐，绝不存明文。 */
export function hashPassword(password: string): string {
  const salt = randomBytes(16).toString('hex');
  const hash = scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${hash}`;
}

export function verifyPassword(password: string, stored: string): boolean {
  if (!stored || !stored.includes(':')) return false;
  const [salt, hex] = stored.split(':');
  const expected = Buffer.from(hex, 'hex');
  const actual = scryptSync(password, salt, expected.length);
  return expected.length === actual.length && timingSafeEqual(expected, actual);
}

/** 手机号/身份证 HMAC：检索与唯一性用不可逆哈希，明文另存加密列。 */
export function hmac(value: string, secret: string): string {
  return createHash('sha256').update(`${secret}:${value}`).digest('hex');
}

/** 身份证 AES-256-GCM 加密：密钥从 jwtSecret 派生，格式 iv:tag:cipher，绝不存明文。 */
export function encryptSensitive(plain: string, secret: string): string {
  const key = createHash('sha256').update(`${secret}:idcard`).digest();
  const iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', key, iv);
  const encrypted = Buffer.concat([cipher.update(plain, 'utf8'), cipher.final()]);
  return `${iv.toString('hex')}:${cipher.getAuthTag().toString('hex')}:${encrypted.toString('hex')}`;
}

/** 解密失败一律回空，不把密文/异常泄漏给上层。 */
export function decryptSensitive(stored: string, secret: string): string {
  try {
    const [ivHex, tagHex, dataHex] = String(stored).split(':');
    if (!ivHex || !tagHex || !dataHex) return '';
    const key = createHash('sha256').update(`${secret}:idcard`).digest();
    const decipher = createDecipheriv('aes-256-gcm', key, Buffer.from(ivHex, 'hex'));
    decipher.setAuthTag(Buffer.from(tagHex, 'hex'));
    return Buffer.concat([decipher.update(Buffer.from(dataHex, 'hex')), decipher.final()]).toString('utf8');
  } catch {
    return '';
  }
}

/** 身份证脱敏展示：仅保留前 6 后 4，中间固定四星。 */
export function maskIdCard(plain: string): string {
  const value = String(plain || '');
  if (value.length < 10) return '****';
  return `${value.slice(0, 6)}****${value.slice(-4)}`;
}
