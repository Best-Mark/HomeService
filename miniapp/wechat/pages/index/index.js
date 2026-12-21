const api = require('../../services/api');
const { ensureLogin } = require('../../utils/auth');
const { getLocation } = require('../../utils/location');

const SERVICES = [
  { key: '日常保洁', icon: '🧹', desc: '按小时计费·专业培训' },
  { key: '深度保洁', icon: '✨', desc: '角落除尘·除螨' },
  { key: '开荒保洁', icon: '🏠', desc: '新居开荒·团队作业' },
  { key: '家电清洗', icon: '🔧', desc: '空调/油烟机清洗' },
  { key: '月嫂育儿', icon: '👶', desc: '持证上岗·可查证书' },
  { key: '老人陪护', icon: '🤝', desc: '耐心细致·实名认证' },
];

Page({
  data: {
    services: SERVICES,
    nearby: [],
    locationText: '定位中…',
  },

  onLoad() {
    // 首屏不强制登录：访客可浏览服务；下单时再 ensureLogin（避免打断浏览）
    this.loadLocation();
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
