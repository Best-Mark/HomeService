import {
  CallHandler,
  ExecutionContext,
  Injectable,
  NestInterceptor,
} from '@nestjs/common';
import { Observable, map } from 'rxjs';
import { ApiResult } from './dto';

/**
 * 统一成功响应。约定：
 * - 业务接口一律返回 { code:0, message:'ok', data, timestamp }
 * - 已自行包装过 ApiResult 的（如支付回调）原样透传，避免二次包装
 * - 流（文件下载/图片）不包装，直接交给 Express
 */
@Injectable()
export class ApiResponseInterceptor implements NestInterceptor {
  intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
    return next.handle().pipe(
      map((data) => {
        if (this.isAlreadyWrapped(data) || this.isStream(data)) return data;
        const result: ApiResult<any> = {
          code: 0,
          message: 'ok',
          data: data ?? null,
          timestamp: Date.now(),
        };
        return result;
      }),
    );
  }

  private isAlreadyWrapped(data: unknown): boolean {
    if (!data || typeof data !== 'object') return false;
    const obj = data as Record<string, unknown>;
    return 'code' in obj && 'message' in obj && 'data' in obj && 'timestamp' in obj;
  }

  private isStream(data: unknown): boolean {
    if (!data || typeof data !== 'object') return false;
    const obj = data as { pipe?: unknown; readable?: unknown };
    return typeof obj.pipe === 'function' || obj.readable === true;
  }
}
