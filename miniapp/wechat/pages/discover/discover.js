const api = require('../../services/api');
const { getLocation } = require('../../utils/location');
const { throttle } = require('../../utils/util');
const serviceTypes = require('../../utils/service-types');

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
    typeOptions: [{ value: '', label: '全部服务' }],
    typeIndex: 0,
    services: [],
    workers: [],
    loading: true,
  },

  async onLoad(options) {
    const skill = options.skill ? decodeURIComponent(options.skill) : '';
    this.setData({ skill });
    await this.loadTypes(skill);
    await this.loadAll();
  },

  async loadTypes(skill) {
    const list = await serviceTypes.load();
    const typeOptions = [{ value: '', label: '全部服务' }, ...serviceTypes.options(list)];
    let typeIndex = 0;
    if (skill) {
      const found = typeOptions.findIndex((item) => item.value === skill);
      if (found >= 0) typeIndex = found;
    }
    this.setData({ typeOptions, typeIndex });
  },

  onServiceTypeChange: throttle(function (e) {
    const typeIndex = Number(e.detail.value);
    const skill = this.data.typeOptions[typeIndex].value;
    this.setData({ typeIndex, skill });
    this.loadAll();
  }, 400),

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

  async loadServices() {
    try {
      const list = await api.publicWorkerServices(this.data.skill || undefined, 50);
      this.setData({ services: list || [] });
    } catch (e) {
      this.setData({ services: [] });
    }
  },

  loadAll() {
    return Promise.all([this.load(), this.loadServices()]);
  },

  onRadiusChange: throttle(function (e) {
    this.setData({ radiusIndex: Number(e.detail.value) });
    this.load();
  }, 400),

  onPullDownRefresh() {
    this.loadAll().then(() => wx.stopPullDownRefresh());
  },

  goService(e) {
    const serviceType = e.currentTarget.dataset.type;
    if (serviceType) wx.setStorageSync('pendingServiceType', serviceType);
    wx.switchTab({ url: '/pages/publish/publish' });
  },

  goPublish() {
    wx.switchTab({ url: '/pages/publish/publish' });
  },
});
