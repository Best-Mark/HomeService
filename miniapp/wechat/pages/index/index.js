const api = require('../../services/api');
const { ensureLogin } = require('../../utils/auth');
const { getLocation } = require('../../utils/location');
const serviceTypes = require('../../utils/service-types');

Page({
  data: {
    services: [],
    nearby: [],
    locationText: '定位中…',
  },

  onLoad() {
    // 首屏不强制登录：访客可浏览服务；下单时再 ensureLogin（避免打断浏览）
    this.loadServiceTypes();
    this.loadLocation();
  },

  async loadServiceTypes() {
    const list = await serviceTypes.load();
    this.setData({ services: list.slice(0, 12) });
  },

  async loadLocation() {
    try {
      const loc = await getLocation();
      this.setData({ locationText: '已获取位置' });
      const list = await api.nearbyWorkers(loc.lat, loc.lng, 5000);
      this.setData({ nearby: list.slice(0, 5) });
    } catch (e) {
      this.setData({ locationText: '未开启定位' });
    }
  },

  goService(e) {
    const key = e.currentTarget.dataset.key;
    wx.navigateTo({ url: `/pages/discover/discover?skill=${encodeURIComponent(key)}` });
  },

  goPublish() {
    wx.switchTab({ url: '/pages/publish/publish' });
  },

  async onPullDownRefresh() {
    await this.loadLocation();
    wx.stopPullDownRefresh();
  },
});
