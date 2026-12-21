"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ORDER_STATUS_LABEL = exports.SettlementStatus = exports.PaymentStatus = exports.OrderStatus = exports.OrderType = exports.WorkerStatus = exports.CertificateStatus = exports.UserStatus = exports.UserRole = void 0;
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
})(OrderStatus || (exports.OrderStatus = OrderStatus = {}));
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
};
//# sourceMappingURL=constants.js.map