"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.encryptSecret = encryptSecret;
exports.decryptSecret = decryptSecret;
exports.maskAccount = maskAccount;
const node_crypto_1 = require("node:crypto");
const ALGORITHM = 'aes-256-gcm';
function keyOf(secret) {
    return (0, node_crypto_1.createHash)('sha256').update(secret || 'home-service').digest();
}
function encryptSecret(value, secret) {
    const iv = (0, node_crypto_1.randomBytes)(12);
    const cipher = (0, node_crypto_1.createCipheriv)(ALGORITHM, keyOf(secret), iv);
    const encrypted = Buffer.concat([cipher.update(String(value), 'utf8'), cipher.final()]);
    const tag = cipher.getAuthTag();
    return `${iv.toString('hex')}:${tag.toString('hex')}:${encrypted.toString('hex')}`;
}
function decryptSecret(stored, secret) {
    try {
        const [ivHex, tagHex, dataHex] = String(stored).split(':');
        if (!ivHex || !tagHex || !dataHex)
            return '';
        const decipher = (0, node_crypto_1.createDecipheriv)(ALGORITHM, keyOf(secret), Buffer.from(ivHex, 'hex'));
        decipher.setAuthTag(Buffer.from(tagHex, 'hex'));
        return Buffer.concat([decipher.update(Buffer.from(dataHex, 'hex')), decipher.final()]).toString('utf8');
    }
    catch {
        return '';
    }
}
function maskAccount(value) {
    const text = String(value || '').trim();
    if (!text)
        return '';
    if (text.length <= 4)
        return '****';
    return `${text.slice(0, 2)}****${text.slice(-4)}`;
}
//# sourceMappingURL=secret.js.map