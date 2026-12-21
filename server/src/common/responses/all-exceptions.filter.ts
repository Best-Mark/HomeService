import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { Request, Response } from 'express';
import { QueryFailedError } from 'typeorm';
import { BizException } from './biz.exception';
import { ApiResult } from './dto';

/** 全局异常兜底：绝不让未捕获异常以 HTML 或空响应泄漏给前端。 */
@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly logger = new Logger(AllExceptionsFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<Request>();

    let httpStatus = HttpStatus.INTERNAL_SERVER_ERROR;
    let code = 500;
    let message = '服务器开小差了，请稍后重试';

    if (exception instanceof BizException) {
      httpStatus = exception.getStatus();
      const body = exception.getResponse() as { code: number; message: string };
      code = body.code;
      message = body.message;
    } else if (exception instanceof HttpException) {
      httpStatus = exception.getStatus();
      code = httpStatus;
      const body = exception.getResponse();
      if (typeof body === 'string') {
        message = body;
      } else if (body && typeof body === 'object') {
        const b = body as { message?: string | string[] };
        message = Array.isArray(b.message) ? b.message.join('；') : b.message ?? exception.message;
      }
    } else if (exception instanceof QueryFailedError) {
      // 数据库约束冲突不暴露原始 SQL 给前端，服务端留日志
      code = 409;
      message = '数据冲突或格式不正确，请检查后重试';
      this.logger.warn(`[DB] ${exception.message}`);
    } else if (exception instanceof Error) {
      message = exception.message;
      this.logger.error(`[UNCAUGHT] ${request.method} ${request.url} ${exception.stack}`);
    }

    // 参数校验类 4xx 保持原样返回，便于前端定位字段
    if (httpStatus >= 400 && httpStatus < 500 && !(exception instanceof BizException)) {
      code = httpStatus;
    }

    const result: ApiResult<null> = {
      code,
      message,
      data: null,
      timestamp: Date.now(),
      path: request.url,
    };
    response.status(httpStatus).json(result);
  }
}
