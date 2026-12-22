const api = require('../../services/api');
const { ensureLogin } = require('../../utils/auth');
const { statusLabel, throttle } = require('../../utils/util');

function shortTime(value) {
  if (!value) return '';
  const d = new Date(String(value));
  if (Number.isNaN(d.getTime())) return '';
  return `${d.getMonth() + 1}/${d.getDate()} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

Page({
  data: {
    stars: [1, 2, 3, 4, 5],
    orders: [],
    loading: true,
    reviewOpen: false,
    reviewOrderId: null,
    reviewRating: 0,
    reviewComment: '',
    reviewBusy: false,
  },

  async onLoad() {
    try {
      await ensureLogin();
    } catch (e) {
      // 登录失败不阻断页面，用户点操作时再重试
    }
    this.load();
  },

  republish(e) {
    const type = e.currentTarget.dataset.type || '';
    wx.navigateTo({ url: `/pages/publish/publish?serviceType=${encodeURIComponent(type)}` });
  },

  async load() {
    this.setData({ loading: true });
    try {
      const list = await api.myOrders();
      this.setData({ orders: (list || []).map(this.decorate) });
    } catch (e) {
      this.setData({ orders: [] });
    } finally {
      this.setData({ loading: false });
    }
  },

  decorate(o) {
    return { ...o, statusText: statusLabel(o.status), expiresText: shortTime(o.expiresAt) };
  },

  onPullDownRefresh() {
    this.load().then(() => wx.stopPullDownRefresh());
  },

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
