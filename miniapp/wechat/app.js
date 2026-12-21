const { ensureLogin } = require('./utils/auth');

App({
  globalData: {
    systemInfo: null,
    location: null,
  },

  onLaunch() {
    // 小程序启动窗口内禁止调 uni.login/wx.* 重逻辑；这里只做轻量初始化
    try {
      this.globalData.systemInfo = wx.getSystemInfoSync();
    } catch (e) {
      // 获取失败不影响主流程
    }
    // 登录延后到首个页面 onReady 由页面按需 ensureLogin，避免启动时序问题
  },

  /** 页面按需调用：确保已登录（登录态缺失时静默 wx.login）。 */
  ensureLogin() {
    return ensureLogin();
  },
});
