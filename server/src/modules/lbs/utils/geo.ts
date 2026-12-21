/**
 * LBS 纯函数工具（不依赖任何地图厂商 SDK，便于单测与离线）。
 * 业务口径：距离用 Haversine，网格用 GeoHash，签到围栏用「当前坐标到服务地址」直线距离。
 */

const EARTH_RADIUS_M = 6371000;
const BASE32 = '0123456789bcdefghjkmnpqrstuvwxyz';

function toRad(deg: number): number {
  return (deg * Math.PI) / 180;
}

/** 两点球面距离，单位米。 */
export function haversine(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return 2 * EARTH_RADIUS_M * Math.asin(Math.min(1, Math.sqrt(a)));
}

/** GeoHash 编码：精度 7 位约 153m×153m，适合网格化调度。 */
export function geoHash(lat: number, lng: number, precision = 7): string {
  let latMin = -90,
    latMax = 90,
    lngMin = -180,
    lngMax = 180;
  let even = true;
  let bit = 0,
    ch = 0;
  let hash = '';

  while (hash.length < precision) {
    if (even) {
      const mid = (lngMin + lngMax) / 2;
      if (lng >= mid) {
        ch |= 1 << (4 - bit);
        lngMin = mid;
      } else {
        lngMax = mid;
      }
    } else {
      const mid = (latMin + latMax) / 2;
      if (lat >= mid) {
        ch |= 1 << (4 - bit);
        latMin = mid;
      } else {
        latMax = mid;
      }
    }
    even = !even;
    if (bit < 4) {
      bit++;
    } else {
      hash += BASE32[ch];
      bit = 0;
      ch = 0;
    }
  }
  return hash;
}

/** 当前格 + 8 邻格；调度时先查本格，无可用师傅再向邻格溢出。 */
export function neighborHashes(hash: string): string[] {
  const idx = (c: string) => BASE32.indexOf(c);
  const last = hash[hash.length - 1];
  const i = idx(last);
  if (i < 0) return [hash];
  const at = (j: number) => BASE32[(i + j + BASE32.length) % BASE32.length];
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

/** 格式化可读距离：抢单大厅卡片直接展示「距您 3.5km」。 */
export function formatDistance(meters: number): string {
  if (meters < 1000) return `距您 ${Math.round(meters / 10) * 10}m`;
  return `距您 ${(meters / 1000).toFixed(1)}km`;
}

/** ETA 粗估：按 25km/h 均速 + 5 分钟接单缓冲。 */
export function estimateEtaMinutes(meters: number): number {
  return Math.max(5, Math.round(meters / 1000 / 25 * 60) + 5);
}
