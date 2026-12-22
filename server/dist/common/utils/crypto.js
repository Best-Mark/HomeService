"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.hashPassword = hashPassword;
exports.verifyPassword = verifyPassword;
exports.hmac = hmac;
exports.encryptSensitive = encryptSensitive;
exports.decryptSensitive = decryptSensitive;
exports.maskIdCard = maskIdCard;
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
function encryptSensitive(plain, secret) {
    const key = (0, node_crypto_1.createHash)('sha256').update(`${secret}:idcard`).digest();
    const iv = (0, node_crypto_1.randomBytes)(12);
    const cipher = (0, node_crypto_1.createCipheriv)('aes-256-gcm', key, iv);
    const encrypted = Buffer.concat([cipher.update(plain, 'utf8'), cipher.final()]);
    return `${iv.toString('hex')}:${cipher.getAuthTag().toString('hex')}:${encrypted.toString('hex')}`;
}
function decryptSensitive(stored, secret) {
    try {
        const [ivHex, tagHex, dataHex] = String(stored).split(':');
        if (!ivHex || !tagHex || !dataHex)
            return '';
        const key = (0, node_crypto_1.createHash)('sha256').update(`${secret}:idcard`).digest();
        const decipher = (0, node_crypto_1.createDecipheriv)('aes-256-gcm', key, Buffer.from(ivHex, 'hex'));
        decipher.setAuthTag(Buffer.from(tagHex, 'hex'));
        return Buffer.concat([decipher.update(Buffer.from(dataHex, 'hex')), decipher.final()]).toString('utf8');
    }
    catch {
        return '';
    }
}
function maskIdCard(plain) {
    const value = String(plain || '');
    if (value.length < 10)
        return '****';
    return `${value.slice(0, 6)}****${value.slice(-4)}`;
}
//# sourceMappingURL=crypto.js.map