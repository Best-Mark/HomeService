# API 约定

Base URL：`http://localhost:3000/api`（Swagger：`/api/docs`）

## 统一响应

```json
{ "code": 0, "message": "ok", "data": {}, "timestamp": 1234567890, "path": "/api/xxx" }
```

- `code === 0` 成功；非 0 看 `message`
- 业务错误 HTTP 200 + code≠0；401 才清 token 跳登录
- 错误码段：1xxx 认证、2xxx 培训、3xxx 订单、4xxx 资金、5xxx LBS

## 接口清单

### 认证 `/auth`
| 方法 | 路径 | 说明 | 鉴权 |
|------|------|------|------|
| POST | /auth/wx/login | 微信登录（code 一次性） | 否 |
| POST | /auth/phone/login | 手机号验证码登录 | 否 |
| POST | /auth/admin/login | 运营后台登录 | 否 |
| POST | /auth/bind-phone | 绑定手机号 | 是 |
| GET | /auth/me | 当前用户 | 是 |

### 用户 `/users`
| 方法 | 路径 | 说明 |
|------|------|------|
| GET | /users/me | 账户资料（users 层） |
| PUT | /users/me | 改昵称/头像 |
| POST | /users/apply-role | 申请企业/机构/领班角色 |
| GET | /users/meta | 枚举字典（公开） |
| GET/PUT | /users/config/:key | 读/写业务配置 |

### 培训准入 `/training`
| 方法 | 路径 | 说明 |
|------|------|------|
| POST | /training/certificates | 机构录成绩发证（≥60 分） |
| POST | /training/certificates/verify | 注册前校验证书码（公开） |
| GET | /training/certificates/mine | 我发的证书 |

### 师傅 `/workers`
| 方法 | 路径 | 说明 |
|------|------|------|
| POST | /workers/register | 持证注册 |
| GET/PUT | /workers/me | 师傅档案 |
| PUT | /workers/status | 接单中/休息中 |
| POST | /workers/location | 上报位置 |
| GET | /workers/nearby | 附近师傅（地图找人） |

### 订单 `/orders`
| 方法 | 路径 | 说明 |
|------|------|------|
| POST | /orders/retail | 标准商城下单 |
| POST | /orders/lead | 发布需求（线索撮合） |
| GET | /orders/hall | 抢单大厅（地址脱敏） |
| GET | /orders/mine | 我下的单 |
| GET | /orders/worker/mine | 我接的单 |
| GET | /orders/:id/recommend | 智能匹配推荐（带推荐理由） |
| POST | /orders/:id/accept | 抢单 |
| POST | /orders/:id/check-in | 围栏签到 |
| POST | /orders/:id/start | 开始服务 |
| POST | /orders/:id/complete | 用户验收 |

### 企业/团队/结算/支付/LBS
- `/companies`：企业认证、列表、审核
- `/teams`：建队、加入、平台锁定
- `/settlements`：订单分账、我的收入、质保金释放
- `/payments`：支付下单、回调、提现（占位待接入真实网关）
- `/lbs/geocode`、`/lbs/distance`、`/lbs/check-fence`

## 鉴权

请求头 `Authorization: Bearer <token>`。公开接口（登录、证书校验、枚举字典、支付回调）免 token。
辅助性「尽力而为」接口可带 `X-Silent-Auth: 1` 头，401 时前端只静默失败不跳登录（防止把匿名访客踢走）。
