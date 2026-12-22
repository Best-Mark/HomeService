export declare enum UserRole {
    CUSTOMER = "customer",
    WORKER = "worker",
    LEADER = "leader",
    COMPANY = "company",
    INSTITUTION = "institution",
    ADMIN = "admin"
}
export declare enum UserStatus {
    PENDING = 0,
    ACTIVE = 1,
    DISABLED = 2
}
export declare enum CertificateStatus {
    ISSUED = 0,
    VERIFIED = 1,
    REVOKED = 2
}
export declare enum WorkerStatus {
    PENDING = 0,
    ONLINE = 1,
    RESTING = 2,
    FROZEN = 3
}
export declare enum OrderType {
    RETAIL = 1,
    BUSINESS = 2
}
export declare enum OrderStatus {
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
    EXPIRED = 10
}
export declare enum AssignMode {
    GRAB = 0,
    DIRECT = 1
}
export declare enum DirectState {
    NONE = 0,
    PENDING_CONFIRM = 1,
    AWAITING_DECISION = 2,
    CONFIRMED = 3
}
export declare enum PaymentStatus {
    PENDING = 0,
    ESCROWED = 1,
    SETTLED = 2,
    REFUNDED = 3
}
export declare enum SettlementStatus {
    PENDING = 0,
    CALCULATED = 1,
    PAID = 2,
    FAILED = 3
}
export declare enum WorkerServiceStatus {
    OFFLINE = 0,
    ONLINE = 1
}
export declare enum WithdrawalStatus {
    PENDING = 0,
    PAID = 1,
    REJECTED = 2
}
export declare enum WithdrawalTarget {
    WECHAT = "wechat",
    ALIPAY = "alipay",
    BANK = "bank"
}
export declare const ORDER_STATUS_LABEL: Record<number, string>;
export declare const SETTLEMENT_STATUS_LABEL: Record<number, string>;
export interface ServiceTypeItem {
    key: string;
    name: string;
    icon: string;
    desc: string;
    group: string;
}
export declare const DEFAULT_SERVICE_TYPES: ServiceTypeItem[];
export interface ManagedServiceTypeItem extends ServiceTypeItem {
    enabled: boolean;
    sort: number;
}
export declare const INITIAL_OPEN_SERVICE_TYPE_COUNT = 6;
export declare function seedServiceTypes(): ManagedServiceTypeItem[];
