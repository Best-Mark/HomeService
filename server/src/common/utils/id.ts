import { randomBytes } from 'node:crypto';

/** 业务单号：时间戳 + 随机串，可读且碰撞概率可忽略。 */
export function bizNo(prefix: string): string {
  const ts = Date.now().toString(36).toUpperCase();
  const rnd = randomBytes(4).toString('hex').toUpperCase();
  return `${prefix}${ts}${rnd}`;
}

/** 结业证书码：培训考核通过后生成，与个人信息强绑定，格式 HT-XXXX-XXXX-XXXX。 */
export function certificateCode(): string {
  const raw = randomBytes(6).toString('hex').toUpperCase();
  return `HT-${raw.slice(0, 4)}-${raw.slice(4, 8)}-${raw.slice(8, 12)}`;
}

/** 邀请码/推荐码：短、无歧义字符（去掉 0/O/1/I）。 */
export function inviteCode(len = 8): string {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const bytes = randomBytes(len);
  let out = '';
  for (let i = 0; i < len; i++) out += alphabet[bytes[i] % alphabet.length];
  return out;
}
