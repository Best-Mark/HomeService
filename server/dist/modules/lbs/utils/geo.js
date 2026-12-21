"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.haversine = haversine;
exports.geoHash = geoHash;
exports.neighborHashes = neighborHashes;
exports.formatDistance = formatDistance;
exports.estimateEtaMinutes = estimateEtaMinutes;
const EARTH_RADIUS_M = 6371000;
const BASE32 = '0123456789bcdefghjkmnpqrstuvwxyz';
function toRad(deg) {
    return (deg * Math.PI) / 180;
}
function haversine(lat1, lng1, lat2, lng2) {
    const dLat = toRad(lat2 - lat1);
    const dLng = toRad(lng2 - lng1);
    const a = Math.sin(dLat / 2) ** 2 +
        Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
    return 2 * EARTH_RADIUS_M * Math.asin(Math.min(1, Math.sqrt(a)));
}
function geoHash(lat, lng, precision = 7) {
    let latMin = -90, latMax = 90, lngMin = -180, lngMax = 180;
    let even = true;
    let bit = 0, ch = 0;
    let hash = '';
    while (hash.length < precision) {
        if (even) {
            const mid = (lngMin + lngMax) / 2;
            if (lng >= mid) {
                ch |= 1 << (4 - bit);
                lngMin = mid;
            }
            else {
                lngMax = mid;
            }
        }
        else {
            const mid = (latMin + latMax) / 2;
            if (lat >= mid) {
                ch |= 1 << (4 - bit);
                latMin = mid;
            }
            else {
                latMax = mid;
            }
        }
        even = !even;
        if (bit < 4) {
            bit++;
        }
        else {
            hash += BASE32[ch];
            bit = 0;
            ch = 0;
        }
    }
    return hash;
}
function neighborHashes(hash) {
    const idx = (c) => BASE32.indexOf(c);
    const last = hash[hash.length - 1];
    const i = idx(last);
    if (i < 0)
        return [hash];
    const at = (j) => BASE32[(i + j + BASE32.length) % BASE32.length];
    const prefix = hash.slice(0, -1);
    return [
        hash,
        prefix + at(-1),
        prefix + at(1),
        prefix + at(-8),
        prefix + at(8),
        prefix + at(-9),
        prefix + at(9),
        prefix + at(-7),
        prefix + at(7),
    ];
}
function formatDistance(meters) {
    if (meters < 1000)
        return `距您 ${Math.round(meters / 10) * 10}m`;
    return `距您 ${(meters / 1000).toFixed(1)}km`;
}
function estimateEtaMinutes(meters) {
    return Math.max(5, Math.round(meters / 1000 / 25 * 60) + 5);
}
//# sourceMappingURL=geo.js.map