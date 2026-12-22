import { createCipheriv, createDecipheriv, createHash, randomBytes } from 'node:crypto';

const ALGORITHM = 'aes-256-gcm';

function keyOf(secret: string): Buffer {
  return createHash('sha256').update(secret || 'home-service').digest();
}

/** 收款账户等敏感值加密存储：AES-256-GCM，密钥来自服务端 JWT_SECRET。 */
export function encryptSecret(value: string, secret: string): string {
  const iv = randomBytes(12);
  const cipher = createCipheriv(ALGORITHM, keyOf(secret), iv);
  const encrypted = Buffer.concat([cipher.update(String(value), 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `${iv.toString('hex')}:${tag.toString('hex')}:${encrypted.toString('hex')}`;
}

export function decryptSecret(stored: string, secret: string): string {
  try {
    const [ivHex, tagHex, dataHex] = String(stored).split(':');
    if (!ivHex || !tagHex || !dataHex) return '';
    const decipher = createDecipheriv(ALGORITHM, keyOf(secret), Buffer.from(ivHex, 'hex'));
    decipher.setAuthTag(Buffer.from(tagHex, 'hex'));
    return Buffer.concat([decipher.update(Buffer.from(dataHex, 'hex')), decipher.final()]).toString('utf8');
  } catch {
    return '';
  }
}

/** 所有下发到前端/后台列表的账户一律只留首尾，绝不返回明文。 */
export function maskAccount(value: string): string {
  const text = String(value || '').trim();
  if (!text) return '';
  if (text.length <= 4) return '****';
  return `${text.slice(0, 2)}****${text.slice(-4)}`;
}
