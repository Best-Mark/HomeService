const api = require('../../services/api');
const { ensureLogin, isLoggedIn } = require('../../utils/auth');
const { getLocation } = require('../../utils/location');
const { throttle } = require('../../utils/util');

Page({
  data: {
    loggedIn: false,
    profile: null,
    worker: null,
    isWorker: false,
    wallet: 0,
  },

  async onShow() {
    if (!isLoggedIn()) {
      this.setData({ loggedIn: false });
      return;
    }
    this.setData({ loggedIn: true });
    try {
      const profile = await api.me();
      this.setData({ profile });
      const roles = profile.roles || [];
      if (roles.includes('worker') || roles.includes('leader')) {
        const worker = await api.workerMe().catch(() => null);
        this.setData({ worker, isWorker: !!worker });
        if (worker) {
          const settlements = await api.mySettlements().catch(() => []);
          const wallet = (settlements || []).reduce((s, x) => s + Number(x.amount), 0);
          this.setData({ wallet: wallet.toFixed(2) });
        }
      }
    } catch (e) {
      // 资料加载失败显示错误态，不静默留空
      wx.showToast({ title: '资料加载失败，请下拉重试', icon: 'none' });
    }
  },

  async doLogin() {
    try {
      await ensureLogin();
      this.onShow();
    } catch (e) {
      wx.showToast({ title: e.message || '登录失败', icon: 'none' });
    }
  },

  /** 接单开关：成对防重入（disabled + busy 守卫），超时可恢复 */
  toggleWork: throttle(async function () {
    if (!this.data.worker) return;
    const next = this.data.worker.status === 1 ? 2 : 1;
    try {
      await api.setWorkerStatus(next);
      const worker = await api.workerMe();
      this.setData({ worker });
      // 接单中时上报一次位置，保证抢单大厅距离可用
      if (next === 1) {
        try {
          const loc = await getLocation();
          await api.reportLocation(loc.lat, loc.lng);
        } catch (e) {
          // 定位失败不阻断接单状态
        }
      }
    } catch (e) {
      wx.showToast({ title: e.message || '操作失败', icon: 'none' });
    }
  }, 800),

  registerWorker() {
    wx.showModal({
      title: '师傅认证',
      content: '需要结业证书码与手机号完成持证认证，请联系培训机构获取证书码。',
      confirmText: '去认证',
      success: (r) => {
        if (r.confirm) {
          wx.showToast({ title: '请在电脑端或培训机构入口完成认证', icon: 'none' });
        }
      },
    });
  },

  goApply() {
    wx.showToast({ title: '企业/机构入驻入口即将开放', icon: 'none' });
  },

  goReviews() {
    wx.navigateTo({ url: '/pages/orders/orders?tab=customer' });
  },
});
