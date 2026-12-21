"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.bizNo = bizNo;
exports.certificateCode = certificateCode;
exports.inviteCode = inviteCode;
const node_crypto_1 = require("node:crypto");
function bizNo(prefix) {
    const ts = Date.now().toString(36).toUpperCase();
    const rnd = (0, node_crypto_1.randomBytes)(4).toString('hex').toUpperCase();
    return `${prefix}${ts}${rnd}`;
}
function certificateCode() {
    const raw = (0, node_crypto_1.randomBytes)(6).toString('hex').toUpperCase();
    return `HT-${raw.slice(0, 4)}-${raw.slice(4, 8)}-${raw.slice(8, 12)}`;
}
function inviteCode(len = 8) {
    const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    const bytes = (0, node_crypto_1.randomBytes)(len);
    let out = '';
    for (let i = 0; i < len; i++)
        out += alphabet[bytes[i] % alphabet.length];
    return out;
}
//# sourceMappingURL=id.js.map