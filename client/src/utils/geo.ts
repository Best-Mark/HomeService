/** 浏览器定位封装：拒绝授权时给明确引导，不静默失败。 */
export function getLocation(): Promise<{ lat: number; lng: number }> {
  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) {
      reject(new Error('当前浏览器不支持定位'));
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => resolve({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
      (err) => {
        if (err.code === err.PERMISSION_DENIED) {
          reject(new Error('需要位置权限才能展示附近师傅，请在浏览器设置中开启'));
        } else {
          reject(new Error('定位失败，请稍后重试'));
        }
      },
      { enableHighAccuracy: true, timeout: 8000, maximumAge: 30000 },
    );
  });
}

export function formatDistance(meters: number): string {
  if (!Number.isFinite(meters)) return '—';
  return meters < 1000 ? `${Math.round(meters / 10) * 10}m` : `${(meters / 1000).toFixed(1)}km`;
}

export function formatMoney(amount: number): string {
  return `¥${Number(amount || 0).toFixed(2)}`;
}

export const STATUS_LABEL: Record<number, string> = {
  0: '待支付',
  1: '已支付·待派单',
  2: '匹配中',
  3: '师傅已接单',
  4: '已上门签到',
  5: '服务进行中',
  6: '待验收',
  7: '已完成',
  8: '已评价',
  9: '已取消',
  10: '已过期·已下架',
};

export function statusLabel(status: number): string {
  return STATUS_LABEL[status] ?? '未知状态';
}
