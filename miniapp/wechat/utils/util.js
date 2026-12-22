function formatMoney(cents) {
  return `¥${(Number(cents || 0) / 100).toFixed(2)}`;
}

function formatDistance(meters) {
  return meters < 1000 ? `${Math.round(meters)}m` : `${(meters / 1000).toFixed(1)}km`;
}

const STATUS_LABEL = {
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

function statusLabel(status) {
  return STATUS_LABEL[status] || '未知状态';
}

function throttle(fn, wait = 600) {
  let last = 0;
  return function (...args) {
    const now = Date.now();
    if (now - last < wait) return;
    last = now;
    return fn.apply(this, args);
  };
}

module.exports = { formatMoney, formatDistance, statusLabel, throttle };
