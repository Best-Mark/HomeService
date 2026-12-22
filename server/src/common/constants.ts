/** 全局枚举唯一真相源：前端通过 /api/meta 拉取，避免两端硬编码漂移。 */

export enum UserRole {
  CUSTOMER = 'customer',
  WORKER = 'worker',
  LEADER = 'leader',
  COMPANY = 'company',
  INSTITUTION = 'institution',
  ADMIN = 'admin',
}

export enum UserStatus {
  PENDING = 0,
  ACTIVE = 1,
  DISABLED = 2,
}

export enum CertificateStatus {
  ISSUED = 0,
  VERIFIED = 1,
  REVOKED = 2,
}

export enum WorkerStatus {
  PENDING = 0,
  ONLINE = 1,
  RESTING = 2,
  FROZEN = 3,
}

export enum OrderType {
  RETAIL = 1,
  BUSINESS = 2,
}

export enum OrderStatus {
  PENDING_PAYMENT = 0,
  PAID = 1,
  MATCHING = 2,
  ACCEPTED = 3,
  CHECKED_IN = 4,
  IN_SERVICE = 5,
  PENDING_ACCEPTANCE = 6,
  COMPLETED = 7,
  RATED = 8,
  CANCELLED = 9,
}

export enum PaymentStatus {
  PENDING = 0,
  ESCROWED = 1,
  SETTLED = 2,
  REFUNDED = 3,
}

export enum SettlementStatus {
  PENDING = 0,
  CALCULATED = 1,
  PAID = 2,
  FAILED = 3,
}

/** 师傅推广服务：上架即可被分享，下架只停新入口，已有链接保留提示。 */
export enum WorkerServiceStatus {
  OFFLINE = 0,
  ONLINE = 1,
}

/** 提现状态：受理 ≠ 到账，已打款需人工确认或网关回调后落定。 */
export enum WithdrawalStatus {
  PENDING = 0,
  PAID = 1,
  REJECTED = 2,
}

export enum WithdrawalTarget {
  WECHAT = 'wechat',
  ALIPAY = 'alipay',
  BANK = 'bank',
}

export const ORDER_STATUS_LABEL: Record<number, string> = {
  0: '待支付',
  1: '已支付·待派单',
  2: '匹配中',
  3: '师傅已接单',
  4: '已上门签到',
  5: '服务进行中',
  6: '待用户验收',
  7: '已完成',
  8: '已评价',
  9: '已取消',
};
