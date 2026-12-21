import { HttpException, HttpStatus } from '@nestjs/common';
export declare class BizException extends HttpException {
    readonly code: number;
    constructor(message: string, code?: number, httpStatus?: HttpStatus);
}
export declare enum BizCode {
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
    OUT_OF_RANGE = 5001
}
