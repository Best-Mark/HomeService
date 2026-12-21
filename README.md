# 家政服务平台（Home Service）

集「培训认证准入、C端标准化服务、B端商单团队协同」于一体的综合性家政服务平台。

## 项目定位

| 维度 | 决策 |
|------|------|
| WEB/H5 端 | Vue3 + Vite + TypeScript，移动端自适应 + 真正的 PC 桌面壳（同路由同页面，只换壳） |
| 小程序 | 微信小程序**原生**优先；支付宝/抖音小程序各自原生（不用 uni-app 跨端） |
| 运营后台 | Vue3 + Vite + TypeScript + Element Plus（PC 桌面） |
| 后端 | Node.js + NestJS + TypeScript |
| 数据库 | 开发 SQLite（零依赖开箱跑）；生产 MySQL 8；缓存 Redis（可选） |
| 架构 | 模块化单体起步，按业务域拆分，量起来再拆微服务 |

## 核心能力

- **供给侧准入**：培训机构录成绩 → 及格发唯一结业证书码 → 师傅持证注册，一码一人
- **C端双轨**：标准商城直接下单 / 结构化发布需求 + LBS 智能匹配推荐（带推荐理由）
- **师傅工作台**：接单开关、抢单大厅（距离筛选 + 智能标签 + 地址脱敏）、抢单防冲突、围栏签到、虚拟号通话、收入提现
- **B端商单**：企业实名认证 + 对公结算、领班组队的团队协同、复杂分账（佣金 + 领班提成 + 队员工时 + 质保金）
- **LBS**：地址解析、GeoHash 网格化调度、Haversine 距离、地理围栏签到、轨迹与 ETA
- **风控**：防飞单（虚拟号 + 履约保证金 + 质保金）、防囤单（进行中订单上限）

## 目录结构

```
home_service/
├── server/          # NestJS 后端（API 唯一数据源）
│   └── src/
│       ├── config/       # 配置唯一真相源（env 校验 + 结构化映射）
│       ├── common/       # 统一响应、异常、守卫、常量、工具
│       ├── database/     # TypeORM + 启动自愈
│       └── modules/      # 业务域：auth/users/training/workers/orders/companies/teams/settlement/payment/lbs/upload
├── client/          # WEB/H5 端（移动端自适应 + PC 桌面壳，Vue3 + Vite）
│   └── src/
│       ├── layout/      # MobileShell（底 tabBar）/ DesktopShell（侧栏+顶栏）
│       ├── components/  # BottomSelect / BottomSheet（禁用原生 select）
│       ├── utils/       # device（PC/H5 判断唯一真相源）/ geo
│       └── views/       # 与小程序对齐的页面组件
├── miniapp/
│   ├── wechat/      # 微信小程序原生（主端，已实现骨架）
│   ├── alipay/      # 支付宝小程序原生（预留）
│   └── douyin/      # 抖音小程序原生（预留）
├── admin/           # 运营后台 Vue3 + Vite
└── docs/            # 架构/数据库/API 文档
```

## 快速启动

### 1. 后端

```bash
cd server
cp .env.example .env
# 修改 .env 里的 JWT_SECRET（必填，至少 8 位）
npm install
npm run start:dev
```

启动后：
- 接口：http://localhost:3000/api
- Swagger 文档：http://localhost:3000/api/docs
- 健康检查：http://localhost:3000/health

开发期手机号验证码固定为 `123456`（`DEV_SMS_CODE` 可改）。运营后台初始账号密码见 `.env`。

### 2. 运营后台

```bash
cd admin
cp .env.example .env
npm install
npm run dev
```

打开 http://localhost:5174，用管理员账号登录。

### 3. WEB/H5 端

```bash
cd client
cp .env.example .env      # 留空走同源 /api + Vite 代理；生产填 HTTPS 域名
npm install
npm run dev
```

打开 http://localhost:5173。窄屏显示移动端界面（底部 tabBar），宽屏（≥1024px + 精确指针）自动切换为 PC 桌面壳（左侧导航 + 顶栏），两者共用同一套页面组件。

### 4. 微信小程序

用微信开发者工具「导入项目」选择 `miniapp/wechat/` 目录，appid 填自己的小程序 AppID。
发布前修改 `miniapp/wechat/config/index.js` 中的 `API_BASE` 为线上 HTTPS 域名。

## 生产切换清单

1. `server/.env`：`DB_TYPE=mysql` + 填 MySQL 连接信息 + `DB_SYNCHRONIZE=false`（改用 migration）
2. `server/.env`：替换 `JWT_SECRET`、配置微信支付/地图/虚拟号密钥
3. `admin/.env`：`VITE_API_BASE` 指向生产 API
4. `client/.env`：`VITE_API_BASE` 指向生产 HTTPS 域名（构建期注入，源码零写死）
5. `miniapp/wechat/config/index.js`：`API_BASE` 指向生产 HTTPS 域名 + 小程序后台配置合法域名
6. 微信支付回调、地图 key、虚拟号需在各自平台开通
7. 后台「系统更新」：`UPDATE_ENABLED=true` + 配 `UPDATE_TOKEN`（随机强令牌）+ `UPDATE_REPO`（owner/repo）；用 pm2 托管进程（`pm2 start server/dist/main.js --name home-service`）以支持零停机 reload

## 自愈与系统更新

### 自愈（自动 + 手动）
后端 `SelfHealService` 在**启动、每 30 分钟、后台手动**三个时机执行同一套幂等修复，只补缺失、绝不覆盖已改配置：
- DB 连通性、9 张核心表结构自检（缺表由 synchronize 补或提示跑 migration）
- 管理员账号、种子配置幂等补齐
- 运行态配置快照（`server/data/runtime-config.json`）缺失时从 DB 回写
- 超 24h 卡单记录待运营处理；超 7 天未更新的接单师傅置休息，防虚假派单
- 每步 try/catch + 日志留痕（`system_logs` 表），任何一步失败不拖垮主流程

后台「自愈状态」页可查看最近自愈结果、各检查项明细、系统事件日志，并手动触发。

### 系统更新（后台）
后台「系统更新」页：检查远端版本（GitHub releases，8s 超时）→ 输入 `UPDATE_TOKEN` 确认 → 执行流水线：
`git pull --ff-only` → server/admin/client 各自 `npm install` + `npm run build` → 延时 3s `pm2 reload`（失败降级 restart，再失败只留明确提示不擅自退出）。

安全守卫：默认关闭（`UPDATE_ENABLED=false`）、管理员 JWT + 额外 `UPDATE_TOKEN` 双重校验、`busy` 防重入、每步 execFile 超时与 try/catch、全程 `system_logs` 留痕。**未开启时执行接口直接拒绝。**

## 开发约定

详见 `docs/` 与 `.codebuddy/rules/`（如有）。核心原则：
- 配置唯一真相源：参数存库，禁止散落硬编码
- 账户资料（users）与师傅档案（workers）严格分离
- 外部调用必须超时 + try/catch + 明确错误文案
- 异步主流程成对防重入（按钮 disabled + 逻辑 busy 守卫）
- 敏感信息脱敏，抢单前隐藏门牌号/电话，通话走虚拟号
- 信息层 / 操作层 / 引导层分离，不把操作和步骤说明堆在信息区
