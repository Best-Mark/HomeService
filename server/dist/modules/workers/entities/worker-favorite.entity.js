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
Object.defineProperty(exports, "__esModule", { value: true });
exports.WorkerFavorite = void 0;
const typeorm_1 = require("typeorm");
let WorkerFavorite = class WorkerFavorite {
    id;
    userId;
    workerId;
    createdAt;
};
exports.WorkerFavorite = WorkerFavorite;
__decorate([
    (0, typeorm_1.PrimaryGeneratedColumn)(),
    __metadata("design:type", Number)
], WorkerFavorite.prototype, "id", void 0);
__decorate([
    (0, typeorm_1.Index)({ unique: true }),
    (0, typeorm_1.Column)({ comment: '关注人 users.id' }),
    __metadata("design:type", Number)
], WorkerFavorite.prototype, "userId", void 0);
__decorate([
    (0, typeorm_1.Index)(),
    (0, typeorm_1.Column)({ comment: '被关注师傅 workers.id' }),
    __metadata("design:type", Number)
], WorkerFavorite.prototype, "workerId", void 0);
__decorate([
    (0, typeorm_1.CreateDateColumn)(),
    __metadata("design:type", Date)
], WorkerFavorite.prototype, "createdAt", void 0);
exports.WorkerFavorite = WorkerFavorite = __decorate([
    (0, typeorm_1.Entity)('worker_favorites')
], WorkerFavorite);
//# sourceMappingURL=worker-favorite.entity.js.map