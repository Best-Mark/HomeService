"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.hashPassword = hashPassword;
exports.verifyPassword = verifyPassword;
exports.hmac = hmac;
const node_crypto_1 = require("node:crypto");
function hashPassword(password) {
    const salt = (0, node_crypto_1.randomBytes)(16).toString('hex');
    const hash = (0, node_crypto_1.scryptSync)(password, salt, 64).toString('hex');
    return `${salt}:${hash}`;
}
function verifyPassword(password, stored) {
    if (!stored || !stored.includes(':'))
        return false;
    const [salt, hex] = stored.split(':');
    const expected = Buffer.from(hex, 'hex');
    const actual = (0, node_crypto_1.scryptSync)(password, salt, expected.length);
    return expected.length === actual.length && (0, node_crypto_1.timingSafeEqual)(expected, actual);
}
function hmac(value, secret) {
    return (0, node_crypto_1.createHash)('sha256').update(`${secret}:${value}`).digest('hex');
}
//# sourceMappingURL=crypto.js.map