const api = require('../../services/api');
const { ensureLogin } = require('../../utils/auth');
const { getLocation } = require('../../utils/location');
const { statusLabel, throttle } = require('../../utils/util');

const TABS = [
  { key: 'customer', label: '我下的单' },
  { key: 'worker', label: '我接的单' },
  { key: 'hall', label: '抢单大厅' },
];

function shortTime(value) {
  if (!value) return '';
  const d = new Date(String(value));
  if (Number.isNaN(d.getTime())) return '';
  return `${d.getMonth() + 1}/${d.getDate()} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

Page({
  data: {
    tabs: TABS,
    stars: [1, 2, 3, 4, 5],
    activeTab: 'customer',
    orders: [],
    loading: true,
    reviewOpen: false,
    reviewOrderId: null,
    reviewRating: 0,
    reviewComment: '',
    reviewBusy: false,
  },

  async onLoad(options) {
    if (options && options.tab) this.setData({ activeTab: options.tab });
    try {
      await ensureLogin();
    } catch (e) {
      // 登录失败不阻断页面，用户点操作时再重试
    }
    this.load();
  },

  switchTab(e) {
    this.setData({ activeTab: e.currentTarget.dataset.key, loading: true });
    this.load();
  },

  republish(e) {
    const type = e.currentTarget.dataset.type || '';
    wx.navigateTo({ url: `/pages/publish/publish?serviceType=${encodeURIComponent(type)}` });
  },

  async load() {
    this.setData({ loading: true });
    try {
      if (this.data.activeTab === 'customer') {
        const list = await api.myOrders();
        this.setData({ orders: list.map(this.decorate) });
      } else if (this.data.activeTab === 'worker') {
        const worker = await api.workerMe().catch(() => null);
        const list = worker ? await api.workerOrders() : [];
        this.setData({ orders: (list || []).map(this.decorate) });
      } else {
        const loc = await getLocation();
        const list = await api.hall(loc.lat, loc.lng, 5000);
        this.setData({ orders: list.map(this.decorateHall) });
      }
    } catch (e) {
      this.setData({ orders: [] });
    } finally {
      this.setData({ loading: false });
    }
  },

  decorate(o) {
    return { ...o, statusText: statusLabel(o.status), expiresText: shortTime(o.expiresAt) };
  },

  decorateHall(o) {
    return { ...o, statusText: '待接单', tags: o.tags || [] };
  },

  onPullDownRefresh() {
    this.load().then(() => wx.stopPullDownRefresh());
  },

  accept: throttle(async function (e) {
    const id = e.currentTarget.dataset.id;
    try {
      await api.acceptOrder(id);
      wx.showToast({ title: '抢单成功', icon: 'success' });
      this.setData({ activeTab: 'worker' });
      this.load();
    } catch (err) {
      wx.showToast({ title: err.message || '抢单失败', icon: 'none' });
    }
  }, 1000),

  checkIn: throttle(async function (e) {
    const id = e.currentTarget.dataset.id;
    try {
      const loc = await getLocation();
      await api.checkIn(id, loc.lat, loc.lng);
      wx.showToast({ title: '签到成功', icon: 'success' });
      this.load();
    } catch (err) {
      wx.showToast({ title: err.message || '签到失败', icon: 'none' });
    }
  }, 1000),

  complete: throttle(async function (e) {
    const id = e.currentTarget.dataset.id;
    const confirm = await new Promise((resolve) => {
      wx.showModal({ title: '确认验收', content: '确认服务已完成并验收通过？', success: (r) => resolve(r.confirm) });
    });
    if (!confirm) return;
    try {
      await api.completeOrder(id);
      wx.showToast({ title: '验收完成', icon: 'success' });
      this.load();
    } catch (err) {
      wx.showToast({ title: err.message || '验收失败', icon: 'none' });
    }
  }, 1000),

  openReview(e) {
    if (this.data.reviewOpen) return;
    this.setData({
      reviewOpen: true,
      reviewOrderId: e.currentTarget.dataset.id,
      reviewRating: 0,
      reviewComment: '',
      reviewBusy: false,
    });
  },

  closeReview() {
    if (this.data.reviewBusy) return;
    this.setData({ reviewOpen: false, reviewOrderId: null });
  },

  noop() {},

  chooseStar(e) {
    this.setData({ reviewRating: Number(e.currentTarget.dataset.star) });
  },

  onReviewInput(e) {
    this.setData({ reviewComment: e.detail.value });
  },

  /** 评价提交：按钮 disabled 态 + reviewBusy 守卫，失败保留输入供重试。 */
  submitReview: throttle(async function () {
    const { reviewBusy, reviewOrderId, reviewRating, reviewComment } = this.data;
    if (reviewBusy || !reviewOrderId || !reviewRating) return;
    this.setData({ reviewBusy: true });
    try {
      await api.rateOrder(reviewOrderId, reviewRating, reviewComment);
      wx.showToast({ title: '评价成功', icon: 'success' });
      this.setData({
        reviewOpen: false,
        reviewOrderId: null,
        reviewRating: 0,
        reviewComment: '',
      });
      this.load();
    } catch (err) {
      wx.showToast({ title: err.message || '评价失败', icon: 'none' });
    } finally {
      this.setData({ reviewBusy: false });
    }
  }, 1000),
});
