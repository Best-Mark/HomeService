import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { BizException, BizCode } from '../../common/responses/biz.exception';
import { UsersService } from '../users/users.service';
import { formatDistance, geoHash, haversine, estimateEtaMinutes } from './utils/geo';

interface TencentGeocodeResponse {
  status: number;
  result?: {
    location?: { lat: number; lng: number };
    address_components?: unknown[];
  };
  message?: string;
}

@Injectable()
export class LbsService {
  private readonly logger = new Logger(LbsService.name);

  constructor(
    private readonly config: ConfigService,
    private readonly users: UsersService,
  ) {}

  /** 地址 → 经纬度。外部 API 必须超时 + try/catch + 明确错误文案。 */
  async geocode(address: string) {
    const key = this.config.get<string>('map.key');
    if (!key) {
      throw new BizException('服务端尚未配置地图密钥（TENCENT_MAP_KEY）', BizCode.FORBIDDEN);
    }
    const url =
      `https://apis.map.qq.com/ws/geocoder/v1/?address=${encodeURIComponent(address)}` +
      `&key=${encodeURIComponent(key)}`;
    try {
      const res = await fetch(url, { signal: AbortSignal.timeout(8000) });
      const data: TencentGeocodeResponse = await res.json();
      if (data.status !== 0 || !data.result?.location) {
        throw new BizException(`地址解析失败：${data.message ?? '未找到该地址'}`, BizCode.OUT_OF_RANGE);
      }
      return data.result.location;
    } catch (e) {
      if (e instanceof BizException) throw e;
      this.logger.warn(`地址解析请求失败: ${(e as Error).message}`);
      throw new BizException('地址解析服务暂时不可用，请稍后重试', BizCode.OUT_OF_RANGE);
    }
  }

  /** 计算距离并给出可读文案，供抢单大厅/推荐理由复用。 */
  distance(from: { lat: number; lng: number }, to: { lat: number; lng: number }) {
    const meters = haversine(from.lat, from.lng, to.lat, to.lng);
    return {
      meters: Math.round(meters),
      text: formatDistance(meters),
      etaMinutes: estimateEtaMinutes(meters),
    };
  }

  /** 围栏签到校验：超范围返回明确错误，前端给「申请异常处理」入口。 */
  async checkFence(
    current: { lat: number; lng: number },
    target: { lat: number; lng: number },
    radiusMeters?: number,
  ) {
    // 围栏半径从 DB 配置读取，运营可在后台调整，无需发版
    const configured = await this.users.getConfig('lbs_fence_radius_m', '200');
    const radius = radiusMeters ?? Number(configured ?? 200);
    const meters = Math.round(haversine(current.lat, current.lng, target.lat, target.lng));
    if (meters > radius) {
      throw new BizException(
        `距离服务地址 ${formatDistance(meters)}，需在 ${radius}m 范围内签到`,
        BizCode.OUT_OF_RANGE,
      );
    }
    return { ok: true, meters, radius };
  }

  /** 网格化调度：优先本格，无可用师傅再向邻格溢出。 */
  gridsFor(lat: number, lng: number, precision = 7) {
    const hash = geoHash(lat, lng, precision);
    return { center: hash, candidates: [hash] };
  }
}
