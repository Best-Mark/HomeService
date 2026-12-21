const { post, setToken, getToken } = require('./request');
const { APP } = require('../config/index');

/**
 * 微信登录：wx.login code 一次性，消费后失败必须重新取 code（禁止重试同一 code）。
 * 全流程成对防重入：wxBusy 守卫 + 超时兜底恢复，绝不永久停在「正在登录」。
 */
let wxBusy = false;
let busyTimer = null;

function login() {
  if (getToken()) return Promise.resolve(getToken());
  if (wxBusy) return Promise.reject(new Error('正在登录，请勿重复点击'));

  wxBusy = true;
  wx.showLoading({ title: '正在登录…', mask: true });
  busyTimer = setTimeout(() => {
    // 超时兜底：任何意外都不永久锁死
    wxBusy = false;
    wx.hideLoading();
  }, 12000);

  return new Promise((resolve, reject) => {
    wx.login({
      timeout: 10000,
      success(res) {
        if (!res.code) return reject(new Error('微信登录失败：未获取到 code'));
        post('/auth/wx/login', { code: res.code, app: APP })
          .then((data) => {
            setToken(data.accessToken);
            resolve(data.accessToken);
          })
          .catch(reject);
      },
      fail: reject,
      complete() {
        clearTimeout(busyTimer);
        wxBusy = false;
        wx.hideLoading();
      },
    });
  });
}

function ensureLogin() {
  return getToken() ? Promise.resolve(getToken()) : login();
}

module.exports = { login, ensureLogin, isLoggedIn: () => !!getToken() };
