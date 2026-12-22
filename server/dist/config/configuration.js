"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.default = () => {
    const dbType = process.env.DB_TYPE === 'mysql' ? 'mysql' : 'sqlite';
    return {
        app: {
            env: process.env.NODE_ENV ?? 'development',
            port: Number(process.env.PORT ?? 3000),
            apiPrefix: process.env.API_PREFIX ?? 'api',
            corsOrigin: process.env.CORS_ORIGIN ?? '*',
        },
        auth: {
            jwtSecret: process.env.JWT_SECRET ?? 'change-me-in-production-please-use-a-long-random-string',
            jwtExpiresIn: process.env.JWT_EXPIRES_IN ?? '7d',
            devSmsCode: process.env.DEV_SMS_CODE ?? '123456',
            adminDefaultUsername: process.env.ADMIN_DEFAULT_USERNAME ?? 'admin',
            adminDefaultPassword: process.env.ADMIN_DEFAULT_PASSWORD ?? 'admin123456',
        },
        db: {
            type: dbType,
            sqlitePath: process.env.DB_SQLITE_PATH ?? './data/home-service.sqlite',
            host: process.env.DB_HOST ?? '127.0.0.1',
            port: Number(process.env.DB_PORT ?? 3306),
            username: process.env.DB_USER ?? 'root',
            password: process.env.DB_PASSWORD ?? '',
            database: process.env.DB_NAME ?? 'home_service',
            synchronize: process.env.DB_SYNCHRONIZE !== 'false',
            logging: process.env.DB_LOGGING === 'true',
        },
        redis: {
            enabled: process.env.REDIS_ENABLED === 'true',
            host: process.env.REDIS_HOST ?? '127.0.0.1',
            port: Number(process.env.REDIS_PORT ?? 6379),
            password: process.env.REDIS_PASSWORD ?? '',
            db: Number(process.env.REDIS_DB ?? 0),
        },
        wechat: {
            appId: process.env.WX_APPID ?? '',
            secret: process.env.WX_SECRET ?? '',
        },
        pay: {
            mchId: process.env.WX_MCH_ID ?? '',
            mchKey: process.env.WX_MCH_KEY ?? '',
            notifyUrl: process.env.WX_PAY_NOTIFY_URL ?? '',
            refundNotifyUrl: process.env.WX_REFUND_NOTIFY_URL ?? '',
        },
        map: {
            key: process.env.TENCENT_MAP_KEY ?? '',
        },
        ocr: {
            secretId: process.env.TENCENT_SECRET_ID ?? '',
            secretKey: process.env.TENCENT_SECRET_KEY ?? '',
            region: process.env.TENCENT_OCR_REGION ?? 'ap-guangzhou',
        },
        identity: {
            photoDir: process.env.IDENTITY_PHOTO_DIR ?? './data/identity-photos',
        },
        virtualNumber: {
            provider: process.env.VIRTUAL_NUMBER_PROVIDER ?? '',
            appId: process.env.VIRTUAL_NUMBER_APP_ID ?? '',
            secret: process.env.VIRTUAL_NUMBER_SECRET ?? '',
        },
        oss: {
            provider: process.env.OSS_PROVIDER ?? 'local',
            localDir: process.env.OSS_LOCAL_DIR ?? './uploads',
            publicBaseUrl: process.env.OSS_PUBLIC_BASE_URL ?? '/uploads',
        },
        system: {
            version: process.env.APP_VERSION ?? '0.1.0',
            repo: process.env.UPDATE_REPO ?? '',
            branch: process.env.UPDATE_BRANCH ?? 'main',
            updateEnabled: process.env.UPDATE_ENABLED === 'true',
            updateToken: process.env.UPDATE_TOKEN ?? '',
            updateRoot: process.env.UPDATE_ROOT ?? '',
            selfHealIntervalMin: Number(process.env.SELF_HEAL_INTERVAL_MIN ?? 30),
        },
    };
};
//# sourceMappingURL=configuration.js.map