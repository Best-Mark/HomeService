"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.normalizeIdCard = normalizeIdCard;
exports.normalizeRealName = normalizeRealName;
const biz_exception_1 = require("../../common/responses/biz.exception");
function normalizeIdCard(value) {
    const id = String(value ?? '').trim().toUpperCase().replace(/\s+/g, '');
    if (!/^\d{17}[\dX]$/.test(id)) {
        throw new biz_exception_1.BizException('请输入正确的 18 位身份证号', biz_exception_1.BizCode.FORBIDDEN);
    }
    const weights = [7, 9, 10, 5, 8, 4, 2, 1, 6, 3, 7, 9, 10, 5, 8, 4, 2];
    const codes = '10X98765432';
    const sum = weights.reduce((acc, weight, index) => acc + Number(id[index]) * weight, 0);
    if (codes[sum % 11] !== id[17]) {
        throw new biz_exception_1.BizException('身份证号校验位不正确，请核对后重试', biz_exception_1.BizCode.FORBIDDEN);
    }
    return id;
}
function normalizeRealName(value) {
    const name = String(value ?? '').trim();
    if (!/^[\u4e00-\u9fa5·]{2,20}$|^[A-Za-z][A-Za-z\s.]{1,39}$/.test(name)) {
        throw new biz_exception_1.BizException('请输入正确的真实姓名（与身份证一致）', biz_exception_1.BizCode.FORBIDDEN);
    }
    return name;
}
//# sourceMappingURL=identity.js.map