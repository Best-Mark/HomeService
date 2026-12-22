"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.requestOrigin = requestOrigin;
exports.requestUrl = requestUrl;
function requestOrigin(req) {
    const rawHost = req.headers['x-forwarded-host'] ?? req.headers.host ?? 'localhost';
    const host = String(Array.isArray(rawHost) ? rawHost[0] : rawHost).split(',')[0].trim();
    const rawProto = req.headers['x-forwarded-proto'] ?? req.protocol ?? 'http';
    const proto = String(Array.isArray(rawProto) ? rawProto[0] : rawProto).split(',')[0].trim();
    return `${proto}://${host}`;
}
function requestUrl(req, path) {
    return `${requestOrigin(req)}${path.startsWith('/') ? path : `/${path}`}`;
}
//# sourceMappingURL=origin.js.map