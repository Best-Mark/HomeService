"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.buildDataSourceOptions = buildDataSourceOptions;
const node_path_1 = require("node:path");
function buildDataSourceOptions(db) {
    const entities = [(0, node_path_1.join)(__dirname, '..', 'modules', '**', 'entities', '*.entity{.ts,.js}')];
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