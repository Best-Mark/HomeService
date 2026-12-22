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
  EXPIRED = 10,
}

/** 撮合方式：抢单（无指定）/ 指定师傅（预填 workerId，不进抢单大厅）。 */
export enum AssignMode {
  GRAB = 0,
  DIRECT = 1,
}

/**
 * 指定单状态机：师傅确认前 → 待用户决策（拒绝/超时）→ 确认接单。
 * 用独立字段表达，避免污染 OrderStatus 的接单/服务状态流转。
 */
export enum DirectState {
  NONE = 0,
  PENDING_CONFIRM = 1,
  AWAITING_DECISION = 2,
  CONFIRMED = 3,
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
  10: '已过期·已下架',
};

/** 结算状态标签：前端从 /users/meta 读取，避免各端硬编码。 */
export const SETTLEMENT_STATUS_LABEL: Record<number, string> = {
  0: '待结算',
  1: '已结算',
  2: '已打款',
  3: '结算失败',
};

/** 服务类型目录项：key 即入库 serviceType，历史存量按中文名精确匹配。 */
export interface ServiceTypeItem {
  key: string;
  name: string;
  icon: string;
  desc: string;
  group: string;
}

/**
 * 默认服务类型目录（配置中心的初始值，运营可改）。
 * 前 6 项与历史硬编码一致，保证存量订单/师傅技能不受影响。
 */
export const DEFAULT_SERVICE_TYPES: ServiceTypeItem[] = [
  { key: '日常保洁', name: '日常保洁', icon: '🧹', desc: '按小时计费·专业培训', group: '家务保洁' },
  { key: '深度保洁', name: '深度保洁', icon: '✨', desc: '角落除尘·除螨', group: '家务保洁' },
  { key: '开荒保洁', name: '开荒保洁', icon: '🏠', desc: '新居开荒·团队作业', group: '家务保洁' },
  { key: '家电清洗', name: '家电清洗', icon: '🔧', desc: '空调/油烟机清洗', group: '清洁养护' },
  { key: '月嫂育儿', name: '月嫂育儿', icon: '👶', desc: '持证上岗·可查证书', group: '家庭照护' },
  { key: '老人陪护', name: '老人陪护', icon: '🤝', desc: '耐心细致·实名认证', group: '家庭照护' },
  { key: '除甲醛', name: '除甲醛', icon: '🌿', desc: '室内空气治理·源头处理', group: '清洁养护' },
  { key: '甲醛检测', name: '甲醛检测', icon: '🧪', desc: '专业仪器·出检测报告', group: '清洁养护' },
  { key: '通下水', name: '通下水', icon: '🚿', desc: '地漏/马桶/洗手池疏通', group: '维修安装' },
  { key: '开锁换锁', name: '开锁换锁', icon: '🔐', desc: '开锁/换锁芯/配钥匙', group: '维修安装' },
  { key: '家具维修', name: '家具维修', icon: '🪑', desc: '桌椅衣柜·补漆加固', group: '维修安装' },
  { key: '家电维修', name: '家电维修', icon: '🛠️', desc: '电视/冰箱/洗衣机', group: '维修安装' },
  { key: '水电维修', name: '水电维修', icon: '⚡', desc: '跳闸/漏水/线路排查', group: '维修安装' },
  { key: '灯具安装', name: '灯具安装', icon: '💡', desc: '灯具/开关/插座安装', group: '维修安装' },
  { key: '门窗维修', name: '门窗维修', icon: '🚪', desc: '合页/门锁/密封条', group: '维修安装' },
  { key: '墙面修补', name: '墙面修补', icon: '🧱', desc: '补洞/刷漆/防霉', group: '维修安装' },
  { key: '瓷砖修补', name: '瓷砖修补', icon: '🧩', desc: '空鼓/裂缝/美缝', group: '维修安装' },
  { key: '空调移机', name: '空调移机', icon: '❄️', desc: '拆装/加氟/回收', group: '维修安装' },
  { key: '智能门锁安装', name: '智能门锁安装', icon: '🔑', desc: '指纹锁/密码锁上门装', group: '维修安装' },
  { key: '网络布线', name: '网络布线', icon: '🌐', desc: '路由器/网线/监控', group: '维修安装' },
  { key: '卫浴安装', name: '卫浴安装', icon: '🚽', desc: '马桶/花洒/浴室柜', group: '维修安装' },
  { key: '晾衣架安装', name: '晾衣架安装', icon: '🧺', desc: '电动/手摇晾衣架', group: '维修安装' },
  { key: '上门做饭', name: '上门做饭', icon: '🍳', desc: '家常菜/私厨/备餐', group: '家庭照护' },
  { key: '病患陪护', name: '病患陪护', icon: '🏥', desc: '院内陪护·按时计费', group: '家庭照护' },
  { key: '产褥护理', name: '产褥护理', icon: '🤱', desc: '产妇护理·月子照护', group: '家庭照护' },
  { key: '育婴早教', name: '育婴早教', icon: '🧸', desc: '0-3岁·科学喂养', group: '家庭照护' },
  { key: '老人助浴', name: '老人助浴', icon: '🛁', desc: '安全助浴·防滑防摔', group: '家庭照护' },
  { key: '陪诊代办', name: '陪诊代办', icon: '📋', desc: '挂号取药·陪同就诊', group: '家庭照护' },
  { key: '家庭收纳', name: '家庭收纳', icon: '🗂️', desc: '衣柜/厨房/全屋整理', group: '家庭照护' },
  { key: '衣物护理', name: '衣物护理', icon: '👔', desc: '熨烫/去渍/改衣', group: '家庭照护' },
  { key: '上门洗衣', name: '上门洗衣', icon: '🧼', desc: '洗烘取送·大件可洗', group: '家庭照护' },
  { key: '宠物照护', name: '宠物照护', icon: '🐶', desc: '喂猫遛狗·上门寄养', group: '宠物生活' },
  { key: '宠物美容', name: '宠物美容', icon: '🐩', desc: '洗澡/剪毛/护理', group: '宠物生活' },
  { key: '搬家搬运', name: '搬家搬运', icon: '📦', desc: '家具拆装·打包搬运', group: '家庭照护' },
  { key: '除虫灭鼠', name: '除虫灭鼠', icon: '🐜', desc: '蟑螂/蚊蝇/鼠患治理', group: '清洁养护' },
  { key: '白蚁防治', name: '白蚁防治', icon: '🐛', desc: '木结构/房屋白蚁治理', group: '清洁养护' },
  { key: '外墙清洗', name: '外墙清洗', icon: '🏢', desc: '高空作业·持证上岗', group: '清洁养护' },
  { key: '地毯清洗', name: '地毯清洗', icon: '🧽', desc: '羊毛/化纤·深度去污', group: '清洁养护' },
  { key: '沙发清洗', name: '沙发清洗', icon: '🛋️', desc: '布艺/皮质·除螨去渍', group: '清洁养护' },
  { key: '窗帘清洗', name: '窗帘清洗', icon: '🪟', desc: '免拆/拆洗·高温除螨', group: '清洁养护' },
  { key: '窗户清洗', name: '窗户清洗', icon: '🪞', desc: '玻璃/窗框·洁净透亮', group: '清洁养护' },
  { key: '绿植养护', name: '绿植养护', icon: '🌱', desc: '修剪/施肥/病虫害', group: '家庭照护' },
  { key: '软装布置', name: '软装布置', icon: '🛋️', desc: '家具摆放/窗帘搭配', group: '家庭照护' },
  { key: '办公保洁', name: '办公保洁', icon: '🏢', desc: '办公室/工位/茶水间', group: '商业服务' },
  { key: '商铺保洁', name: '商铺保洁', icon: '🛍️', desc: '门店/展厅/日常保洁', group: '商业服务' },
  { key: '展会保洁', name: '展会保洁', icon: '🎪', desc: '展台/会场·临时驻场', group: '商业服务' },
  { key: '上门洗车', name: '上门洗车', icon: '🚗', desc: '内外清洁·预约上门', group: '汽车生活' },
  { key: '汽车保养', name: '汽车保养', icon: '🔧', desc: '机油/滤芯/基础检测', group: '汽车生活' },
];

/** 后台管理用的分类项：目录字段 + 启停 + 排序，存库为唯一真相源。 */
export interface ManagedServiceTypeItem extends ServiceTypeItem {
  enabled: boolean;
  sort: number;
}

/** 初始只开放历史核心 6 项，其余预置但停用，由运营在后台逐步开放。 */
export const INITIAL_OPEN_SERVICE_TYPE_COUNT = 6;

/** 生成服务类型种子：前 N 项启用、其余停用，供后台逐项开放。 */
export function seedServiceTypes(): ManagedServiceTypeItem[] {
  return DEFAULT_SERVICE_TYPES.map((item, index) => ({
    ...item,
    enabled: index < INITIAL_OPEN_SERVICE_TYPE_COUNT,
    sort: index + 1,
  }));
}
