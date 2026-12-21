# 抖音小程序（原生，待开发）

按用户定稿：微信小程序优先，其它小程序一律**原生开发**，不用 uni-app 跨端编译。

本目录预留抖音小程序原生工程（`.ttml` / `.ttss` / `.js` / `.json`）。
后端接口、数据库、业务规则完全复用 `server/`，仅前端 UI 按抖音设计规范重做。

## 开发约定
- 接口域名与微信小程序一致（见 `../wechat/config/index.js` 的 `API_BASE`）。
- 登录走 `tt.login` 拿 code → 后端需新增 `POST /auth/douyin/login`（当前 `AuthService.wxLogin` 明确拒绝非 wechat 来源，接入时按同样结构补 code2session）。
- 抖音场景偏内容种草，可从短视频/直播挂服务卡片跳小程序，落地页复用「发布需求」与「找师傅」。
