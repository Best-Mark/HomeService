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
├── deploy/          # Git 自动上线发布链（deploy-git / deploy-server / check-remote / server-init-git / project.json）
├── .githooks/       # pre-push 推送归属校验（一项目一名一钥）
├── nginx-proxy.conf # Nginx 反代参考配置（index.html 必须 no-cache）
├── package.json     # monorepo 根（npm workspaces + 统一脚本）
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
3. 执行结构迁移：`npm run build:server && npm run migrate`（存量库补列/补索引，见下文「数据库迁移」）
4. `admin/.env`：`VITE_API_BASE` 指向生产 API
5. `client/.env`：`VITE_API_BASE` 指向生产 HTTPS 域名（构建期注入，源码零写死）
6. `miniapp/wechat/config/index.js`：`API_BASE` 指向生产 HTTPS 域名 + 小程序后台配置合法域名
7. 微信支付回调、地图 key、虚拟号需在各自平台开通
8. 后台「系统更新」：`UPDATE_ENABLED=true` + 配 `UPDATE_TOKEN`（随机强令牌）+ `UPDATE_REPO`（owner/repo）；用 pm2 托管进程（`pm2 start server/dist/main.js --name home-service`）以支持零停机 reload
9. `server/.env` 配 `SELF_ORIGIN=https://你的域名`（仅用于 og:image 绝对地址 / canonical / sitemap；留空则全走相对路径，域名可移植）

## 自愈与系统更新

### 自愈（自动 + 手动）
后端 `SelfHealService` 在**启动、每 30 分钟、后台手动**三个时机执行同一套幂等修复，只补缺失、绝不覆盖已改配置：
- DB 连通性、9 张核心表结构自检（缺表由 synchronize 补或提示跑 migration）
- 版本化结构迁移（`schema_migrations`，与 `npm run migrate` 共用同一模块，失败项下次自动重试）
- 管理员账号、种子配置幂等补齐
- 运行态配置快照（`server/data/runtime-config.json`）缺失时从 DB 回写
- 超 24h 卡单记录待运营处理；超 7 天未更新的接单师傅置休息，防虚假派单
- 每步 try/catch + 日志留痕（`system_logs` 表），任何一步失败不拖垮主流程

后台「自愈状态」页可查看最近自愈结果、各检查项明细、系统事件日志，并手动触发。

### 网站管理与 SEO（借鉴 MShop 站点设置，补齐 keywords）
管理后台「网站管理」页配置 **LOGO / 网站标题 / SEO 关键词 / 网站简介 / 品牌标语**：
- 存 `system_configs.site_info`（JSON，DB 唯一真相源），启动自愈只补种子不覆盖已改值
- LOGO 走 `/api/upload/image` 上传，预览后立即写入表单，点「保存并生效」才落库
- 匿名读 `GET /api/public/config/site_info`（白名单，仅此键可读，带 `X-Silent-Auth` 失败不踢登录）；管理员读写 `GET/PUT /api/system/site`
- 保存后**立即重烘** `client/dist/index.html`：`<title>` / `description` / `keywords` / `og:*` / `canonical` / favicon / `#seo-summary` 静态正文（爬虫可读，Vue 挂载后无感替换）
- 三个烘焙入口共用同一份实现：后台保存、服务启动、部署脚本；CLI 可手动执行 `npm run seo`
- 客户端运行时从公开接口刷新 meta/og/favicon，并按路由重算标题（页面名 · 站点名）
- 域名不写死：只有配了 `SELF_ORIGIN` 才生成绝对 og:image / canonical / sitemap.xml / robots.txt；同源资源一律相对路径

### 数据库迁移（版本化，可审计）
补列/补索引/数据回填统一登记在 `schema_migrations` 表（id / 分组 / 说明 / 状态 / 耗时 / 错误 / 时间），
SQLite / MySQL 双兼容。规则：迁移 id 发布后不可改名；新增只能追加到
`server/src/database/migrations/schema-migrations.ts` 数组末尾；每条迁移自身幂等并返回
`{ changed }`；失败项记 `failed` 不算完成，下次启动自动重试。

```bash
npm run build:server && npm run migrate           # 执行待应用迁移（幂等）
npm run build:server && npm run migrate status    # 查看当前迁移状态
```

启动自愈也会自动执行同一套迁移，存量库升级无需人工介入。

### 发布链（Git 自动上线，借鉴 MShop）
本地一键发布 → `release` 分支 → 服务器每分钟自动拉取上线：

```bash
npm run deploy                    # 构建三端 → 重放发布物 → push origin release
npm run deploy -- 修复说明         # 带发布说明（进 commit message）
npm run deploy -- --skip-build 说明 # 跳过构建（用现有 dist）
npm run deploy -- --no-push        # 只本地提交 release，不推送（联调/演练）
npm run check:git                  # 推送归属校验（一项目一名一钥）
npm run hooks:install              # 安装 pre-push 钩子（每台机器一次）
```

- 发布物 = client/dist + admin/dist + server/src + server/dist（预编译，服务器不构建）+ miniapp 源码 + deploy-server.sh + project.json；绝不入库 node_modules/uploads/.env/data/日志。
- 服务器一次性接入：`GIT_DEPLOY_URL=git@github.com:<owner>/<repo>.git bash deploy/server-init-git.sh /www/wwwroot/站点目录`，之后 cron 每分钟拉取：有更新 → 依赖指纹变了先 `npm ci`（失败自动回滚 node_modules 且不重启）→ server 代码/依赖变了才 `pm2 restart home-service`（纯静态免重启）→ `/health` 健康检查。
- 部署脚本带并发锁、CRLF 自修复、fetch 连续失败告警、崩溃循环兜底停进程、日志轮转。
- 远端归属校验：`deploy/project.json` 登记 `repo`（owner/repo）后启用强校验（防「钥匙路由配错 → 静默停更」事故）；未登记时告警放行（fail-open）。
- Nginx 反代参考 `nginx-proxy.conf`：注意 `location = /index.html` 精确匹配 no-cache（三个坑见文件内注释）。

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
