import { BizException, BizCode } from '../../common/responses/biz.exception';

/** 身份证号格式：18 位，前 17 位数字，末位数字或 X（含校验位）。 */
export function normalizeIdCard(value: unknown): string {
  const id = String(value ?? '').trim().toUpperCase().replace(/\s+/g, '');
  if (!/^\d{17}[\dX]$/.test(id)) {
    throw new BizException('请输入正确的 18 位身份证号', BizCode.FORBIDDEN);
  }
  const weights = [7, 9, 10, 5, 8, 4, 2, 1, 6, 3, 7, 9, 10, 5, 8, 4, 2];
  const codes = '10X98765432';
  const sum = weights.reduce((acc, weight, index) => acc + Number(id[index]) * weight, 0);
  if (codes[sum % 11] !== id[17]) {
    throw new BizException('身份证号校验位不正确，请核对后重试', BizCode.FORBIDDEN);
  }
  return id;
}

/** 真实姓名：2-20 位，允许中文、少数民族间隔号与英文字母。 */
export function normalizeRealName(value: unknown): string {
  const name = String(value ?? '').trim();
  if (!/^[\u4e00-\u9fa5·]{2,20}$|^[A-Za-z][A-Za-z\s.]{1,39}$/.test(name)) {
    throw new BizException('请输入正确的真实姓名（与身份证一致）', BizCode.FORBIDDEN);
  }
  return name;
}
