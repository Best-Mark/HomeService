"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var AllExceptionsFilter_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.AllExceptionsFilter = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("typeorm");
const biz_exception_1 = require("./biz.exception");
let AllExceptionsFilter = AllExceptionsFilter_1 = class AllExceptionsFilter {
    logger = new common_1.Logger(AllExceptionsFilter_1.name);
    catch(exception, host) {
        const ctx = host.switchToHttp();
        const response = ctx.getResponse();
        const request = ctx.getRequest();
        let httpStatus = common_1.HttpStatus.INTERNAL_SERVER_ERROR;
        let code = 500;
        let message = '服务器开小差了，请稍后重试';
        if (exception instanceof biz_exception_1.BizException) {
            httpStatus = exception.getStatus();
            const body = exception.getResponse();
            code = body.code;
            message = body.message;
        }
        else if (exception instanceof common_1.HttpException) {
            httpStatus = exception.getStatus();
            code = httpStatus;
            const body = exception.getResponse();
            if (typeof body === 'string') {
                message = body;
            }
            else if (body && typeof body === 'object') {
                const b = body;
                message = Array.isArray(b.message) ? b.message.join('；') : b.message ?? exception.message;
            }
        }
        else if (exception instanceof typeorm_1.QueryFailedError) {
            code = 409;
            message = '数据冲突或格式不正确，请检查后重试';
            this.logger.warn(`[DB] ${exception.message}`);
        }
        else if (exception instanceof Error) {
            message = exception.message;
            this.logger.error(`[UNCAUGHT] ${request.method} ${request.url} ${exception.stack}`);
        }
        if (httpStatus >= 400 && httpStatus < 500 && !(exception instanceof biz_exception_1.BizException)) {
            code = httpStatus;
        }
        const result = {
            code,
            message,
            data: null,
            timestamp: Date.now(),
            path: request.url,
        };
        response.status(httpStatus).json(result);
    }
};
exports.AllExceptionsFilter = AllExceptionsFilter;
exports.AllExceptionsFilter = AllExceptionsFilter = AllExceptionsFilter_1 = __decorate([
    (0, common_1.Catch)()
], AllExceptionsFilter);
//# sourceMappingURL=all-exceptions.filter.js.map