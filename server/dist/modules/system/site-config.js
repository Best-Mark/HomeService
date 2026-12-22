"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.PUBLIC_CONFIG_KEYS = exports.DEFAULT_SITE_INFO = exports.SITE_CONFIG_KEY = void 0;
exports.normalizeSiteInfo = normalizeSiteInfo;
exports.sanitizeSiteInfo = sanitizeSiteInfo;
exports.SITE_CONFIG_KEY = 'site_info';
exports.DEFAULT_SITE_INFO = {
    logo: '',
    title: '安心到家',
    keywords: '家政服务,上门保洁,家电清洗,保姆月嫂,维修疏通',
    description: '安心到家 - 持证上门、就近匹配、平台托管，让家政服务更安心。',
    slogan: '持证上门 · 明码标价 · 平台托管',
};
exports.PUBLIC_CONFIG_KEYS = new Set([exports.SITE_CONFIG_KEY]);
const LIMITS = {
    logo: 500,
    title: 60,
    keywords: 255,
    description: 500,
    slogan: 60,
};
const plain = (v, max) => {
    const s = typeof v === 'string' ? v : '';
    return s.replace(/<[^>]*>/g, '').replace(/\s+/g, ' ').trim().slice(0, max);
};
function normalizeSiteInfo(raw) {
    let obj = {};
    if (typeof raw === 'string') {
        try {
            const parsed = JSON.parse(raw);
            if (parsed && typeof parsed === 'object')
                obj = parsed;
        }
        catch {
        }
    }
    else if (raw && typeof raw === 'object') {
        obj = raw;
    }
    const result = {};
    for (const key of Object.keys(exports.DEFAULT_SITE_INFO)) {
        const value = plain(obj[key], LIMITS[key]);
        result[key] = value || exports.DEFAULT_SITE_INFO[key];
    }
    return result;
}
function sanitizeSiteInfo(input) {
    const merged = normalizeSiteInfo(JSON.stringify(input || {}));
    merged.logo = plain(input?.logo, LIMITS.logo);
    merged.slogan = plain(input?.slogan, LIMITS.slogan) || exports.DEFAULT_SITE_INFO.slogan;
    return merged;
}
//# sourceMappingURL=site-config.js.map