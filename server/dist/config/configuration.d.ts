declare const _default: () => {
    app: {
        env: string;
        port: number;
        apiPrefix: string;
        corsOrigin: string;
    };
    auth: {
        jwtSecret: string;
        jwtExpiresIn: string;
        devSmsCode: string;
        adminDefaultUsername: string;
        adminDefaultPassword: string;
    };
    db: {
        type: string;
        sqlitePath: string;
        host: string;
        port: number;
        username: string;
        password: string;
        database: string;
        synchronize: boolean;
        logging: boolean;
    };
    redis: {
        enabled: boolean;
        host: string;
        port: number;
        password: string;
        db: number;
    };
    wechat: {
        appId: string;
        secret: string;
    };
    pay: {
        mchId: string;
        mchKey: string;
        notifyUrl: string;
        refundNotifyUrl: string;
    };
    map: {
        key: string;
    };
    ocr: {
        secretId: string;
        secretKey: string;
        region: string;
    };
    identity: {
        photoDir: string;
    };
    virtualNumber: {
        provider: string;
        appId: string;
        secret: string;
    };
    oss: {
        provider: string;
        localDir: string;
        publicBaseUrl: string;
    };
    system: {
        version: string;
        repo: string;
        branch: string;
        updateEnabled: boolean;
        updateToken: string;
        updateRoot: string;
        selfHealIntervalMin: number;
    };
};
export default _default;
