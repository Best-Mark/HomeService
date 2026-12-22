# 数据库设计

开发默认 SQLite（`server/data/home-service.sqlite`），生产切 MySQL 8（改 `DB_TYPE=mysql`）。实体定义在 `server/src/modules/*/entities/`，TypeORM 自动同步。

## 表清单

### users（平台账号）
| 字段 | 类型 | 说明 |
|------|------|------|
| id | PK | |
| username | varchar(64) | 后台登录用户名（唯一，可空） |
| openid / unionid | varchar(64) | 微信身份（唯一，可空） |
| phone / phoneHash | varchar | 手机号（明文 + HMAC 检索） |
| passwordHash | varchar(128) | scrypt + 盐，select:false |
| nickname / avatar | | 账户资料，**与名片/师傅档案无关** |
| roles | simple-json | 角色数组：customer/worker/leader/company/institution/admin |
| status | tinyint | 0 待激活 1 正常 2 禁用 |

### certificates（结业证书）
| 字段 | 说明 |
|------|------|
| code | HT-XXXX-XXXX-XXXX，唯一，绑定学员 |
| institutionId | 发证机构 users.id |
| traineeName / traineePhoneHash | 学员身份 |
| score | 考核分，≥60 才发证 |
| status | 0 已发放 1 已核销 2 作废 |

### workers（师傅档案）
| 字段 | 说明 |
|------|------|
| userId | 关联 users.id（唯一） |
| certificateCode | 关联证书，一码一人 |
| skills | 技能标签 JSON |
| serviceGrids | 服务网格 geohash 数组 |
| rating / completedOrders | 评分 / 完成单数 |
| status | 0 待审 1 接单中 2 休息中 3 冻结 |
| latitude / longitude | 实时位置 + locationUpdatedAt |

### orders（订单，散单+商单共用）
| 字段 | 说明 |
|------|------|
| orderNo | 业务单号 |
| type | 1 散单 2 商单 |
| customerId / workerId / teamId | 关联方 |
| serviceType / description / attachments | 需求内容（语音/图片） |
| amount | 金额（decimal） |
| status | 见状态机 |
| paymentStatus | 0 待支付 1 托管 2 已结算 3 已退款 |
| serviceAt / durationHours | 预约档期 |
| address / latitude / longitude | 服务地址（脱敏展示） |
| checkedInAt | 围栏签到时间 |

### companies（企业档案）
营业执照认证、账期（即时/月结/季结）、授信额度、认证状态。

### teams（商单团队）
orderId + leaderWorkerId + memberWorkerIds + status（组队中/待审/锁定/作业中/已验收）+ 保证金。

### settlements（分账流水）
orderId + workerId + amount + commissionRate + workMinutes + status + retentionBatch（质保金批次）。

### system_configs（配置真相源）
key + value + description。启动自愈 INSERT OR IGNORE，后台可改。
`site_info` 的 value 为 JSON：`{ logo, title, keywords, description, slogan }`（网站管理页维护，供 SEO 烘焙与客户端运行时读取；匿名接口仅白名单此键）。

## 索引与约束

- 唯一索引：users.username/openid/unionid/phoneHash、certificates.code、workers.userId/certificateCode、orders.orderNo、system_configs.key
- 普通索引：orders.customerId/workerId、settlements.orderId/workerId、certificates.traineePhoneHash
- 复合索引（经版本化迁移登记）：orders(status,createdAt) / orders(customerId,status) / orders(workerId,status) / workers(status,locationUpdatedAt) / system_logs(kind,createdAt)
- decimal 用于金额，禁止用 float（精度）

## 迁移策略

- 开发：`DB_SYNCHRONIZE=true`，TypeORM 自动建表改表
- 生产：`DB_SYNCHRONIZE=false`，结构演进走**版本化迁移** `server/src/database/migrations/schema-migrations.ts`：
  - 每条变更登记在 `schema_migrations` 表（id / grp / descr / status / duration_ms / error / applied_at），可审计
  - 迁移函数自身幂等（缺列才补、缺索引才建），返回 `{ changed }`；`applied`=本次真变更，`present`=历史已存在补登记，`failed`=下次自动重试
  - 迁移 id 发布后不可改名，新增只允许追加到数组末尾
  - 入口两个：启动自愈（SelfHealService）自动执行；CLI `npm run build:server && npm run migrate [status]`
  - SQLite / MySQL 双兼容（information_schema / PRAGMA 分支探测）
