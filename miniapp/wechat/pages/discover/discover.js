const api = require('../../services/api');
const { getLocation } = require('../../utils/location');
const { throttle } = require('../../utils/util');

const RADIUS_OPTIONS = [
  { value: 3000, label: '3km' },
  { value: 5000, label: '5km' },
  { value: 10000, label: '10km' },
];

Page({
  data: {
    skill: '',
    radiusOptions: RADIUS_OPTIONS,
    radiusIndex: 1,
    workers: [],
    loading: true,
  },

  onLoad(options) {
    this.setData({ skill: options.skill ? decodeURIComponent(options.skill) : '' });
    this.load();
  },

  async load() {
    this.setData({ loading: true });
    try {
      const loc = await getLocation();
      const radius = RADIUS_OPTIONS[this.data.radiusIndex].value;
      const list = await api.nearbyWorkers(loc.lat, loc.lng, radius, this.data.skill || undefined);
      this.setData({ workers: list });
    } catch (e) {
      this.setData({ workers: [] });
    } finally {
      this.setData({ loading: false });
    }
  },

  onRadiusChange: throttle(function (e) {
    this.setData({ radiusIndex: Number(e.detail.value) });
    this.load();
  }, 400),

  onPullDownRefresh() {
    this.load().then(() => wx.stopPullDownRefresh());
  },

  goPublish() {
    wx.switchTab({ url: '/pages/publish/publish' });
  },
});
