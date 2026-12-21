/**
 * 位置能力：定位授权拒绝时给明确引导，不静默失败。
 * 用于地址解析、抢单大厅距离筛选、上门签到围栏校验。
 */
function getLocation() {
  return new Promise((resolve, reject) => {
    wx.getLocation({
      type: 'gcj02',
      isHighAccuracy: true,
      highAccuracyExpireTime: 4000,
      success: (res) => resolve({ lat: res.latitude, lng: res.longitude }),
      fail(err) {
        const msg = String(err.errMsg || '');
        if (msg.includes('auth deny') || msg.includes('authorize')) {
          wx.showModal({
            title: '需要位置权限',
            content: '用于展示附近师傅与上门签到，请在设置中开启位置权限',
            confirmText: '去设置',
            success(r) {
              if (r.confirm) wx.openSetting();
            },
          });
        }
        reject(new Error('定位失败：' + msg));
      },
    });
  });
}

/** 选择地图点位：发布需求时精确到门牌号。 */
function chooseLocation() {
  return new Promise((resolve, reject) => {
    wx.chooseLocation({
      success: (res) =>
        resolve({
          name: res.name,
          address: res.address,
          lat: res.latitude,
          lng: res.longitude,
        }),
      fail: reject,
    });
  });
}

module.exports = { getLocation, chooseLocation };
