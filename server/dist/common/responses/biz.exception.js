"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.BizCode = exports.BizException = void 0;
const common_1 = require("@nestjs/common");
class BizException extends common_1.HttpException {
    code;
    constructor(message, code = 400, httpStatus = common_1.HttpStatus.OK) {
        super({ code, message }, httpStatus);
        this.code = code;
    }
}
exports.BizException = BizException;
var BizCode;
(function (BizCode) {
    BizCode[BizCode["UNAUTHORIZED"] = 1001] = "UNAUTHORIZED";
    BizCode[BizCode["FORBIDDEN"] = 1003] = "FORBIDDEN";
    BizCode[BizCode["NOT_FOUND"] = 1004] = "NOT_FOUND";
    BizCode[BizCode["CERT_INVALID"] = 2001] = "CERT_INVALID";
    BizCode[BizCode["CERT_USED"] = 2002] = "CERT_USED";
    BizCode[BizCode["ORDER_CONFLICT"] = 3001] = "ORDER_CONFLICT";
    BizCode[BizCode["ORDER_STATE"] = 3002] = "ORDER_STATE";
    BizCode[BizCode["GRAB_FAILED"] = 3003] = "GRAB_FAILED";
    BizCode[BizCode["INSUFFICIENT_BALANCE"] = 4001] = "INSUFFICIENT_BALANCE";
    BizCode[BizCode["SETTLE_FAILED"] = 4002] = "SETTLE_FAILED";
    BizCode[BizCode["OUT_OF_RANGE"] = 5001] = "OUT_OF_RANGE";
})(BizCode || (exports.BizCode = BizCode = {}));
//# sourceMappingURL=biz.exception.js.map