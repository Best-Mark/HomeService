/**
 * 小程序构建期配置。
 * 原生小程序没有 Vite 的 import.meta.env，所以域名集中在此文件，
 * 发布前改 API_BASE 一处即可（禁止在业务代码里散落写死域名）。
 */
const API_BASE = 'http://localhost:3000/api';

// 不同环境可在此切换；正式发布只改 API_BASE 常量
const ENV = 'dev'; // dev | staging | prod

module.exports = {
  API_BASE,
  ENV,
  // 微信小程序来源标识（后端据此选择 code2session 应用）
  APP: 'wechat',
  // 上传/图片域名白名单需在小程序后台配置
  STATIC_BASE: API_BASE.replace(/\/api$/, ''),
};
