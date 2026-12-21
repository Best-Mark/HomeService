"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.LbsController = void 0;
const common_1 = require("@nestjs/common");
const swagger_1 = require("@nestjs/swagger");
const class_validator_1 = require("class-validator");
const class_transformer_1 = require("class-transformer");
const lbs_service_1 = require("./lbs.service");
class GeocodeQuery {
    address;
}
__decorate([
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], GeocodeQuery.prototype, "address", void 0);
class DistanceQuery {
    lat1;
    lng1;
    lat2;
    lng2;
}
__decorate([
    (0, class_transformer_1.Type)(() => Number),
    (0, class_validator_1.IsNumber)(),
    __metadata("design:type", Number)
], DistanceQuery.prototype, "lat1", void 0);
__decorate([
    (0, class_transformer_1.Type)(() => Number),
    (0, class_validator_1.IsNumber)(),
    __metadata("design:type", Number)
], DistanceQuery.prototype, "lng1", void 0);
__decorate([
    (0, class_transformer_1.Type)(() => Number),
    (0, class_validator_1.IsNumber)(),
    __metadata("design:type", Number)
], DistanceQuery.prototype, "lat2", void 0);
__decorate([
    (0, class_transformer_1.Type)(() => Number),
    (0, class_validator_1.IsNumber)(),
    __metadata("design:type", Number)
], DistanceQuery.prototype, "lng2", void 0);
class FenceDto {
    currentLat;
    currentLng;
    targetLat;
    targetLng;
    radius;
}
__decorate([
    (0, class_transformer_1.Type)(() => Number),
    (0, class_validator_1.IsNumber)(),
    __metadata("design:type", Number)
], FenceDto.prototype, "currentLat", void 0);
__decorate([
    (0, class_transformer_1.Type)(() => Number),
    (0, class_validator_1.IsNumber)(),
    __metadata("design:type", Number)
], FenceDto.prototype, "currentLng", void 0);
__decorate([
    (0, class_transformer_1.Type)(() => Number),
    (0, class_validator_1.IsNumber)(),
    __metadata("design:type", Number)
], FenceDto.prototype, "targetLat", void 0);
__decorate([
    (0, class_transformer_1.Type)(() => Number),
    (0, class_validator_1.IsNumber)(),
    __metadata("design:type", Number)
], FenceDto.prototype, "targetLng", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_transformer_1.Type)(() => Number),
    (0, class_validator_1.IsNumber)(),
    __metadata("design:type", Number)
], FenceDto.prototype, "radius", void 0);
let LbsController = class LbsController {
    lbs;
    constructor(lbs) {
        this.lbs = lbs;
    }
    geocode(q) {
        return this.lbs.geocode(q.address);
    }
    distance(q) {
        return this.lbs.distance({ lat: q.lat1, lng: q.lng1 }, { lat: q.lat2, lng: q.lng2 });
    }
    checkFence(dto) {
        return this.lbs.checkFence({ lat: dto.currentLat, lng: dto.currentLng }, { lat: dto.targetLat, lng: dto.targetLng }, dto.radius);
    }
};
exports.LbsController = LbsController;
__decorate([
    (0, common_1.Get)('geocode'),
    (0, swagger_1.ApiOperation)({ summary: '地址解析为经纬度（腾讯地图）' }),
    __param(0, (0, common_1.Query)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [GeocodeQuery]),
    __metadata("design:returntype", void 0)
], LbsController.prototype, "geocode", null);
__decorate([
    (0, common_1.Get)('distance'),
    (0, swagger_1.ApiOperation)({ summary: '两点距离 + 可读文案 + ETA' }),
    __param(0, (0, common_1.Query)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [DistanceQuery]),
    __metadata("design:returntype", void 0)
], LbsController.prototype, "distance", null);
__decorate([
    (0, common_1.Post)('check-fence'),
    (0, swagger_1.ApiOperation)({ summary: '围栏校验（上门签到用）' }),
    __param(0, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [FenceDto]),
    __metadata("design:returntype", void 0)
], LbsController.prototype, "checkFence", null);
exports.LbsController = LbsController = __decorate([
    (0, swagger_1.ApiTags)('LBS'),
    (0, common_1.Controller)('lbs'),
    __metadata("design:paramtypes", [lbs_service_1.LbsService])
], LbsController);
//# sourceMappingURL=lbs.controller.js.map