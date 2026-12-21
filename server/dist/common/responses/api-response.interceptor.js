"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.ApiResponseInterceptor = void 0;
const common_1 = require("@nestjs/common");
const rxjs_1 = require("rxjs");
let ApiResponseInterceptor = class ApiResponseInterceptor {
    intercept(context, next) {
        return next.handle().pipe((0, rxjs_1.map)((data) => {
            if (this.isAlreadyWrapped(data) || this.isStream(data))
                return data;
            const result = {
                code: 0,
                message: 'ok',
                data: data ?? null,
                timestamp: Date.now(),
            };
            return result;
        }));
    }
    isAlreadyWrapped(data) {
        if (!data || typeof data !== 'object')
            return false;
        const obj = data;
        return 'code' in obj && 'message' in obj && 'data' in obj && 'timestamp' in obj;
    }
    isStream(data) {
        if (!data || typeof data !== 'object')
            return false;
        const obj = data;
        return typeof obj.pipe === 'function' || obj.readable === true;
    }
};
exports.ApiResponseInterceptor = ApiResponseInterceptor;
exports.ApiResponseInterceptor = ApiResponseInterceptor = __decorate([
    (0, common_1.Injectable)()
], ApiResponseInterceptor);
//# sourceMappingURL=api-response.interceptor.js.map