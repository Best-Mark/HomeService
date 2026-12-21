const { API_BASE } = require('../config/index');

const TOKEN_KEY = 'hs_token';

function getToken() {
  return wx.getStorageSync(TOKEN_KEY) || '';
}

function setToken(token) {
  wx.setStorageSync(TOKEN_KEY, token);
}

/**
 * 统一请求封装：
 * - 自动带 Authorization
 * - 统一处理后端 { code, message, data } 包
 * - 业务错误 code!==0 只 toast，不盲目跳登录
 * - 401 才清 token 跳登录（与 MShop 教训一致：辅助接口用 silent 头避免误踢）
 */
function request(options) {
  const { url, method = 'GET', data, silent = false, loading = false, header = {} } = options;

  if (loading) wx.showLoading({ title: '处理中…', mask: true });

  return new Promise((resolve, reject) => {
    wx.request({
      url: url.startsWith('http') ? url : `${API_BASE}${url}`,
      method,
      data,
      header: {
        'Content-Type': 'application/json',
        Authorization: getToken() ? `Bearer ${getToken()}` : '',
        ...(silent ? { 'X-Silent-Auth': '1' } : {}),
        ...header,
      },
      timeout: 15000,
      success(res) {
        const body = res.data;
        if (res.statusCode === 401 && !silent) {
          wx.removeStorageSync(TOKEN_KEY);
          wx.navigateTo({ url: '/pages/login/login' });
          return reject(new Error('登录已过期，请重新登录'));
        }
        if (body && typeof body === 'object' && 'code' in body) {
          if (body.code === 0) return resolve(body.data);
          const err = new Error(body.message || '请求失败');
          err.code = body.code;
          if (!silent && body.message) wx.showToast({ title: body.message, icon: 'none' });
          return reject(err);
        }
        resolve(body);
      },
      fail(err) {
        if (!silent) wx.showToast({ title: '网络异常，请稍后重试', icon: 'none' });
        reject(err);
      },
      complete() {
        if (loading) wx.hideLoading();
      },
    });
  });
}

const get = (url, data, opts) => request({ url, data, method: 'GET', ...opts });
const post = (url, data, opts) => request({ url, data, method: 'POST', ...opts });
const put = (url, data, opts) => request({ url, data, method: 'PUT', ...opts });

module.exports = { request, get, post, put, getToken, setToken, TOKEN_KEY };
