const api = require('../../services/api');
const { ensureLogin } = require('../../utils/auth');
const { chooseLocation } = require('../../utils/location');
const { throttle } = require('../../utils/util');
const serviceTypes = require('../../utils/service-types');

/** 人性化：需求模板一键填、语音转文字、地图选点、薪资区间，减少打字 */
Page({
  data: {
    templates: [],
    serviceType: '',
    description: '',
    amount: '',
    address: '',
    latitude: null,
    longitude: null,
    serviceAt: '',
    validHours: 72,
    validHourLabels: ['24 小时', '48 小时', '72 小时（推荐）', '7 天'],
    validHourValues: [24, 48, 72, 168],
    validHourIndex: 2,
    busy: false,
  },

  async onLoad(options) {
    const list = await serviceTypes.load();
    const templates = serviceTypes.names(list);
    const pending = wx.getStorageSync('pendingServiceType');
    if (pending) wx.removeStorageSync('pendingServiceType');
    const wanted = (options && options.serviceType) || pending || '';
    const serviceType = wanted && templates.indexOf(wanted) >= 0 ? wanted : '';
    this.setData({ templates, serviceType });
  },

  async chooseTemplate(e) {
    this.setData({ serviceType: e.currentTarget.dataset.key });
  },

  onDescInput(e) {
    this.setData({ description: e.detail.value });
  },

  onAmountInput(e) {
    this.setData({ amount: e.detail.value });
  },

  /** 语音转文字：微信同声传译插件未接入时，引导用户用输入法语音输入（当前口径） */
  startVoice() {
    wx.showToast({ title: '可使用输入法语音输入，长按话筒转文字', icon: 'none' });
  },

  chooseImage() {
    wx.chooseMedia({
      count: 3,
      mediaType: ['image'],
      success: (res) => {
        const urls = res.tempFiles.map((f) => f.tempFilePath);
        this.setData({ description: this.data.description + `\n[图片 ${urls.length} 张]` });
      },
    });
  },

  async chooseAddress() {
    try {
      const loc = await chooseLocation();
      this.setData({
        address: `${loc.name} ${loc.address}`,
        latitude: loc.lat,
        longitude: loc.lng,
      });
    } catch (e) {
      // 用户取消选择，静默返回即可
    }
  },

  onTimeChange(e) {
    this.setData({ serviceAt: e.detail.value });
  },

  onValidHoursChange(e) {
    const index = Number(e.detail.value);
    this.setData({ validHourIndex: index, validHours: this.data.validHourValues[index] });
  },

  submit: throttle(async function () {
    if (this.data.busy) return;
    const { serviceType, amount, address, latitude, longitude, validHours } = this.data;
    if (!serviceType) return wx.showToast({ title: '请选择服务类型', icon: 'none' });
    if (!amount || Number(amount) <= 0) return wx.showToast({ title: '请填写预算', icon: 'none' });
    if (!latitude) return wx.showToast({ title: '请选择服务地址', icon: 'none' });

    this.setData({ busy: true });
    try {
      await ensureLogin();
      await api.publishLead({
        serviceType,
        description: this.data.description,
        amount: Number(amount),
        address,
        latitude,
        longitude,
        validHours,
        serviceAt: this.data.serviceAt ? new Date(this.data.serviceAt).toISOString() : undefined,
      });
      wx.showToast({ title: '发布成功，正在智能匹配', icon: 'success' });
      setTimeout(() => wx.switchTab({ url: '/pages/orders/orders' }), 800);
    } catch (e) {
      wx.showToast({ title: e.message || '发布失败', icon: 'none' });
    } finally {
      this.setData({ busy: false });
    }
  }, 1500),
});
