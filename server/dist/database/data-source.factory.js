"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.buildDataSourceOptions = buildDataSourceOptions;
const company_entity_1 = require("../modules/companies/entities/company.entity");
const order_entity_1 = require("../modules/orders/entities/order.entity");
const refund_record_entity_1 = require("../modules/payment/entities/refund-record.entity");
const review_entity_1 = require("../modules/reviews/entities/review.entity");
const settlement_entity_1 = require("../modules/settlement/entities/settlement.entity");
const system_log_entity_1 = require("../modules/system/entities/system-log.entity");
const team_entity_1 = require("../modules/teams/entities/team.entity");
const certificate_entity_1 = require("../modules/training/entities/certificate.entity");
const system_config_entity_1 = require("../modules/users/entities/system-config.entity");
const user_entity_1 = require("../modules/users/entities/user.entity");
const withdrawal_account_entity_1 = require("../modules/withdrawals/entities/withdrawal-account.entity");
const withdrawal_entity_1 = require("../modules/withdrawals/entities/withdrawal.entity");
const worker_service_entity_1 = require("../modules/worker-services/entities/worker-service.entity");
const worker_entity_1 = require("../modules/workers/entities/worker.entity");
const worker_favorite_entity_1 = require("../modules/workers/entities/worker-favorite.entity");
const entities = [
    company_entity_1.Company,
    order_entity_1.Order,
    refund_record_entity_1.RefundRecord,
    review_entity_1.Review,
    settlement_entity_1.Settlement,
    system_log_entity_1.SystemLog,
    team_entity_1.Team,
    certificate_entity_1.Certificate,
    system_config_entity_1.SystemConfig,
    user_entity_1.User,
    withdrawal_account_entity_1.WithdrawalAccount,
    withdrawal_entity_1.Withdrawal,
    worker_service_entity_1.WorkerService,
    worker_entity_1.Worker,
    worker_favorite_entity_1.WorkerFavorite,
];
function buildDataSourceOptions(db) {
    const common = {
        entities,
        synchronize: db.synchronize,
        logging: db.logging,
        retryAttempts: 5,
        retryDelay: 1500,
    };
    if (db.type === 'mysql') {
        return {
            type: 'mysql',
            host: db.host,
            port: db.port,
            username: db.username,
            password: db.password,
            database: db.database,
            charset: 'utf8mb4',
            ...common,
        };
    }
    return {
        type: 'better-sqlite3',
        database: db.sqlitePath,
        ...common,
    };
}
//# sourceMappingURL=data-source.factory.js.map