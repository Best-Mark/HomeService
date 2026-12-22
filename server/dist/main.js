"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
require("reflect-metadata");
const common_1 = require("@nestjs/common");
const config_1 = require("@nestjs/config");
const core_1 = require("@nestjs/core");
const swagger_1 = require("@nestjs/swagger");
const cookie_parser_1 = __importDefault(require("cookie-parser"));
const express_1 = __importDefault(require("express"));
const node_fs_1 = require("node:fs");
const node_path_1 = require("node:path");
const app_module_1 = require("./app.module");
const all_exceptions_filter_1 = require("./common/responses/all-exceptions.filter");
const api_response_interceptor_1 = require("./common/responses/api-response.interceptor");
async function bootstrap() {
    const app = await core_1.NestFactory.create(app_module_1.AppModule);
    const config = app.get(config_1.ConfigService);
    const prefix = config.get('app.apiPrefix') ?? 'api';
    const origin = config.get('app.corsOrigin') ?? '*';
    app.setGlobalPrefix(prefix, { exclude: ['health'] });
    app.use((0, cookie_parser_1.default)());
    const uploadDir = (0, node_path_1.resolve)(config.get('oss.localDir') || './uploads');
    (0, node_fs_1.mkdirSync)(uploadDir, { recursive: true });
    app.use('/uploads', express_1.default.static(uploadDir, { maxAge: '7d', immutable: true }));
    app.enableCors({
        origin: origin === '*' ? true : origin.split(',').map((s) => s.trim()),
        credentials: true,
    });
    app.useGlobalPipes(new common_1.ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: false,
        transform: true,
        transformOptions: { enableImplicitConversion: true },
    }));
    app.useGlobalInterceptors(new api_response_interceptor_1.ApiResponseInterceptor());
    app.useGlobalFilters(new all_exceptions_filter_1.AllExceptionsFilter());
    if (config.get('app.env') !== 'production') {
        const swaggerConfig = new swagger_1.DocumentBuilder()
            .setTitle('家政服务平台 API')
            .setDescription('培训准入 / C端撮合 / B端商单 / 资金结算')
            .setVersion('0.1.0')
            .addBearerAuth()
            .build();
        const document = swagger_1.SwaggerModule.createDocument(app, swaggerConfig);
        swagger_1.SwaggerModule.setup(`${prefix}/docs`, app, document);
    }
    const port = config.get('app.port') ?? 3000;
    await app.listen(port);
    console.log(`\n[家政服务平台] 启动成功`);
    console.log(`  本地地址: http://localhost:${port}`);
    console.log(`  接口文档: http://localhost:${port}/${prefix}/docs`);
    console.log(`  健康检查: http://localhost:${port}/health\n`);
}
void bootstrap();
//# sourceMappingURL=main.js.map