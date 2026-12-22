"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.INITIAL_OPEN_SERVICE_TYPE_COUNT = exports.DEFAULT_SERVICE_TYPES = exports.SETTLEMENT_STATUS_LABEL = exports.ORDER_STATUS_LABEL = exports.WithdrawalTarget = exports.WithdrawalStatus = exports.WorkerServiceStatus = exports.SettlementStatus = exports.PaymentStatus = exports.DirectState = exports.AssignMode = exports.OrderStatus = exports.OrderType = exports.WorkerStatus = exports.CertificateStatus = exports.UserStatus = exports.UserRole = void 0;
exports.seedServiceTypes = seedServiceTypes;
var UserRole;
(function (UserRole) {
    UserRole["CUSTOMER"] = "customer";
    UserRole["WORKER"] = "worker";
    UserRole["LEADER"] = "leader";
    UserRole["COMPANY"] = "company";
    UserRole["INSTITUTION"] = "institution";
    UserRole["ADMIN"] = "admin";
})(UserRole || (exports.UserRole = UserRole = {}));
var UserStatus;
(function (UserStatus) {
    UserStatus[UserStatus["PENDING"] = 0] = "PENDING";
    UserStatus[UserStatus["ACTIVE"] = 1] = "ACTIVE";
    UserStatus[UserStatus["DISABLED"] = 2] = "DISABLED";
})(UserStatus || (exports.UserStatus = UserStatus = {}));
var CertificateStatus;
(function (CertificateStatus) {
    CertificateStatus[CertificateStatus["ISSUED"] = 0] = "ISSUED";
    CertificateStatus[CertificateStatus["VERIFIED"] = 1] = "VERIFIED";
    CertificateStatus[CertificateStatus["REVOKED"] = 2] = "REVOKED";
})(CertificateStatus || (exports.CertificateStatus = CertificateStatus = {}));
var WorkerStatus;
(function (WorkerStatus) {
    WorkerStatus[WorkerStatus["PENDING"] = 0] = "PENDING";
    WorkerStatus[WorkerStatus["ONLINE"] = 1] = "ONLINE";
    WorkerStatus[WorkerStatus["RESTING"] = 2] = "RESTING";
    WorkerStatus[WorkerStatus["FROZEN"] = 3] = "FROZEN";
})(WorkerStatus || (exports.WorkerStatus = WorkerStatus = {}));
var OrderType;
(function (OrderType) {
    OrderType[OrderType["RETAIL"] = 1] = "RETAIL";
    OrderType[OrderType["BUSINESS"] = 2] = "BUSINESS";
})(OrderType || (exports.OrderType = OrderType = {}));
var OrderStatus;
(function (OrderStatus) {
    OrderStatus[OrderStatus["PENDING_PAYMENT"] = 0] = "PENDING_PAYMENT";
    OrderStatus[OrderStatus["PAID"] = 1] = "PAID";
    OrderStatus[OrderStatus["MATCHING"] = 2] = "MATCHING";
    OrderStatus[OrderStatus["ACCEPTED"] = 3] = "ACCEPTED";
    OrderStatus[OrderStatus["CHECKED_IN"] = 4] = "CHECKED_IN";
    OrderStatus[OrderStatus["IN_SERVICE"] = 5] = "IN_SERVICE";
    OrderStatus[OrderStatus["PENDING_ACCEPTANCE"] = 6] = "PENDING_ACCEPTANCE";
    OrderStatus[OrderStatus["COMPLETED"] = 7] = "COMPLETED";
    OrderStatus[OrderStatus["RATED"] = 8] = "RATED";
    OrderStatus[OrderStatus["CANCELLED"] = 9] = "CANCELLED";
    OrderStatus[OrderStatus["EXPIRED"] = 10] = "EXPIRED";
})(OrderStatus || (exports.OrderStatus = OrderStatus = {}));
var AssignMode;
(function (AssignMode) {
    AssignMode[AssignMode["GRAB"] = 0] = "GRAB";
    AssignMode[AssignMode["DIRECT"] = 1] = "DIRECT";
})(AssignMode || (exports.AssignMode = AssignMode = {}));
var DirectState;
(function (DirectState) {
    DirectState[DirectState["NONE"] = 0] = "NONE";
    DirectState[DirectState["PENDING_CONFIRM"] = 1] = "PENDING_CONFIRM";
    DirectState[DirectState["AWAITING_DECISION"] = 2] = "AWAITING_DECISION";
    DirectState[DirectState["CONFIRMED"] = 3] = "CONFIRMED";
})(DirectState || (exports.DirectState = DirectState = {}));
var PaymentStatus;
(function (PaymentStatus) {
    PaymentStatus[PaymentStatus["PENDING"] = 0] = "PENDING";
    PaymentStatus[PaymentStatus["ESCROWED"] = 1] = "ESCROWED";
    PaymentStatus[PaymentStatus["SETTLED"] = 2] = "SETTLED";
    PaymentStatus[PaymentStatus["REFUNDED"] = 3] = "REFUNDED";
})(PaymentStatus || (exports.PaymentStatus = PaymentStatus = {}));
var SettlementStatus;
(function (SettlementStatus) {
    SettlementStatus[SettlementStatus["PENDING"] = 0] = "PENDING";
    SettlementStatus[SettlementStatus["CALCULATED"] = 1] = "CALCULATED";
    SettlementStatus[SettlementStatus["PAID"] = 2] = "PAID";
    SettlementStatus[SettlementStatus["FAILED"] = 3] = "FAILED";
})(SettlementStatus || (exports.SettlementStatus = SettlementStatus = {}));
var WorkerServiceStatus;
(function (WorkerServiceStatus) {
    WorkerServiceStatus[WorkerServiceStatus["OFFLINE"] = 0] = "OFFLINE";
    WorkerServiceStatus[WorkerServiceStatus["ONLINE"] = 1] = "ONLINE";
})(WorkerServiceStatus || (exports.WorkerServiceStatus = WorkerServiceStatus = {}));
var WithdrawalStatus;
(function (WithdrawalStatus) {
    WithdrawalStatus[WithdrawalStatus["PENDING"] = 0] = "PENDING";
    WithdrawalStatus[WithdrawalStatus["PAID"] = 1] = "PAID";
    WithdrawalStatus[WithdrawalStatus["REJECTED"] = 2] = "REJECTED";
})(WithdrawalStatus || (exports.WithdrawalStatus = WithdrawalStatus = {}));
var WithdrawalTarget;
(function (WithdrawalTarget) {
    WithdrawalTarget["WECHAT"] = "wechat";
    WithdrawalTarget["ALIPAY"] = "alipay";
    WithdrawalTarget["BANK"] = "bank";
})(WithdrawalTarget || (exports.WithdrawalTarget = WithdrawalTarget = {}));
exports.ORDER_STATUS_LABEL = {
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
exports.SETTLEMENT_STATUS_LABEL = {
    0: '待结算',
    1: '已结算',
    2: '已打款',
    3: '结算失败',
};
exports.DEFAULT_SERVICE_TYPES = [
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
exports.INITIAL_OPEN_SERVICE_TYPE_COUNT = 6;
function seedServiceTypes() {
    return exports.DEFAULT_SERVICE_TYPES.map((item, index) => ({
        ...item,
        enabled: index < exports.INITIAL_OPEN_SERVICE_TYPE_COUNT,
        sort: index + 1,
    }));
}
//# sourceMappingURL=constants.js.map