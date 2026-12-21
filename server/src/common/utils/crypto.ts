import { createHash, randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';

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

/** 手机号 HMAC：检索用不可逆哈希，明文另存加密列。 */
export function hmac(value: string, secret: string): string {
  return createHash('sha256').update(`${secret}:${value}`).digest('hex');
}
