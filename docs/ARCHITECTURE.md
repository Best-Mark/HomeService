# 架构设计

## 总体架构

```
┌─────────────┐  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐
│ WEB/H5 端    │  │ 微信小程序   │  │ 支付宝/抖音  │  │ 运营后台PC   │
│ Vue3+Vite    │  │ (原生)      │  │ (原生,预留)  │  │ Vue3+Vite   │
│ H5自适应+PC壳│  │             │  │             │  │             │
└──────┬──────┘  └──────┬──────┘  └──────┬──────┘  └──────┬──────┘
       │                │                │                │
       └────────────────┼────────────────┼────────────────┘
                        │ HTTPS / REST
              ┌─────────▼──────────┐
              │  NestJS API 网关层  │
              │ 统一响应/异常/鉴权   │
              └─────────┬──────────┘
                        │
   ┌──────────┬─────────┼─────────┬──────────┐
   │          │         │         │          │
认证域      交易域     供给侧    资金域      LBS域
auth       orders    training  settlement  lbs
users      teams     workers   payment
companies
   │          │         │         │          │
   └──────────┴─────────┼─────────┴──────────┘
                        │
              ┌─────────▼──────────┐
              │  MySQL / SQLite     │
              │  Redis(可选)        │
              └────────────────────┘
```

## 分层约定

- **Controller 层**：只做参数校验与路由，不写业务逻辑
- **Service 层**：业务规则与事务，跨模块通过 Service 调用（不直接操作别模块的 Repository）
- **Entity 层**：数据模型，字段加中文 comment 说明业务口径
- **Common 层**：统一响应包、异常过滤器、JWT 守卫、枚举常量、工具函数

## 关键设计决策

### 1. 模块化单体起步
PRD 建议微服务，但新项目早期微服务会带来分布式事务、部署、调试成本。当前按业务域分模块（Module），模块间边界清晰，未来可平滑拆成独立服务。

### H5 与 PC 同构（WEB/H5 端）
`client/` 以移动端自适应为基础，PC 版是真正的桌面壳而非简单拉宽：
- `utils/device.ts` 是设备判断唯一真相源（`min-width:1024px and pointer:fine`），`App.vue` 按设备条件挂载 `MobileShell`（底 tabBar）或 `DesktopShell`（固定侧栏 + 顶栏 + 内容区）
- 同一套路由与页面组件（`views/`），PC 只换壳 + `desktop.css` 宽屏多栏覆盖层，不动业务逻辑、不拆多入口/多 HTML
- 菜单唯一真相源 `config/nav.ts`，H5 底栏与 PC 侧栏共用
- 所有下拉用 `BottomSelect`（底部弹窗），禁用原生 `<select>`；兼容老 WebView（target es2018 / cssTarget chrome61，不用 `inset:0`，`env(safe-area-inset-*)` 两级兜底，宽屏 fixed 底部条限宽居中）
- 域名构建期注入（`VITE_API_BASE` → `__API_BASE__`），源码零写死

### 自愈与系统更新（SystemModule）
- `SelfHealService` 三处共用同一幂等入口：启动（`BootstrapService`）、`@Cron` 每 30 分钟、后台手动。检查项：DB 连通、核心表、管理员、种子配置、运行态快照回写、卡单检测、僵尸师傅复位；每步 try/catch + `system_logs` 留痕，失败不拖垮主流程，下次自动补。
- `UpdateService` 更新流水线：`git pull --ff-only` → 三端 install+build → 延时 `pm2 reload`。默认关闭，需管理员 JWT + `UPDATE_TOKEN` 双重守卫、`busy` 防重入、execFile 超时 + try/catch。命令绝不静默吞错。
- 自愈/更新均通过 `system_logs` 表记录 kind/status/message/detail，后台可追溯。

### 2. 配置唯一真相源
`configuration.ts` 映射环境变量；业务参数（佣金比例、围栏半径等）存 `system_configs` 表，后台可改即时生效。启动自愈（`BootstrapService`）只补缺失项，绝不覆盖运营已改的值。

### 3. 账户与档案分离
`users`（登录账号、昵称、头像、手机号）与 `workers`（师傅档案、证书、技能、位置）一对一但字段严格分离。任何接口不得混用两者字段。

### 4. 统一响应与错误码
所有接口返回 `{ code, message, data, timestamp, path }`。业务异常 HTTP 状态保持 200，前端只看 `code`；HTTP 401 才触发登录跳转。错误码分段：1xxx 认证、2xxx 培训、3xxx 订单、4xxx 资金、5xxx LBS。

### 5. 自愈 / 健壮 / 兼容
- 启动幂等补目录、管理员、种子配置
- 外部调用（微信登录、地图、支付）全带超时 + try/catch + 明确错误文案
- 异步主流程成对防重入（按钮 disabled + busy 守卫 + 一次性 code 禁止重试）
- 存量 schema 用 TypeORM synchronize（开发）/ migration（生产），不破坏老数据

## 业务状态机

**C端散单**：待支付 → 已支付(待派单) → 师傅已接单 → 上门签到(围栏校验) → 服务中 → 待验收 → 已完成 → 已评价

**B端商单**：企业发布 → 平台评估 → 领班承接 → 团队组建 → 平台审核锁定 → 进场打卡 → 进度更新 → 企业验收 → 对公结算 → 团队分账

## 外部依赖接入点（占位，待配置密钥放开）

| 能力 | 模块 | 说明 |
|------|------|------|
| 微信登录 | `AuthService.wxLogin` | code2session，已实现框架 |
| 微信支付 V3 | `PaymentService` | 下单/回调验签/提现，占位 |
| 腾讯地图 | `LbsService.geocode` | 地址解析，已实现框架 |
| 虚拟号 | 待接入 | 隐私通话，防飞单 |
| 保险 API | 待接入 | 商单强制投保 |
