import { HttpException, HttpStatus } from '@nestjs/common';

/**
 * 业务异常：HTTP 状态保持 200，前端只看 body.code。
 * 这样网关/小程序不会把业务校验失败误判成网络层错误。
 */
export class BizException extends HttpException {
  readonly code: number;

  constructor(message: string, code = 400, httpStatus: HttpStatus = HttpStatus.OK) {
    super({ code, message }, httpStatus);
    this.code = code;
  }
}

/** 常用错误码段：1xxx 通用认证 / 2xxx 培训准入 / 3xxx 订单 / 4xxx 资金 / 5xxx LBS */
export enum BizCode {
  UNAUTHORIZED = 1001,
  FORBIDDEN = 1003,
  NOT_FOUND = 1004,
  CERT_INVALID = 2001,
  CERT_USED = 2002,
  ORDER_CONFLICT = 3001,
  ORDER_STATE = 3002,
  GRAB_FAILED = 3003,
  INSUFFICIENT_BALANCE = 4001,
  SETTLE_FAILED = 4002,
  OUT_OF_RANGE = 5001,
}
