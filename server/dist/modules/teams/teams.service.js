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
exports.TeamsService = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const typeorm_2 = require("typeorm");
const biz_exception_1 = require("../../common/responses/biz.exception");
const team_entity_1 = require("./entities/team.entity");
let TeamsService = class TeamsService {
    teams;
    constructor(teams) {
        this.teams = teams;
    }
    async create(orderId, leaderWorkerId, depositAmount = 0) {
        const existing = await this.teams.findOne({ where: { orderId } });
        if (existing)
            throw new biz_exception_1.BizException('该商单已有团队', biz_exception_1.BizCode.FORBIDDEN);
        const team = this.teams.create({
            orderId,
            leaderWorkerId,
            memberWorkerIds: [],
            status: 0,
            depositAmount: depositAmount.toFixed(2),
        });
        await this.teams.save(team);
        return team;
    }
    async join(teamId, workerId) {
        const team = await this.teams.findOne({ where: { id: teamId } });
        if (!team)
            throw new biz_exception_1.BizException('团队不存在', biz_exception_1.BizCode.NOT_FOUND);
        if (team.status !== 0)
            throw new biz_exception_1.BizException('团队已锁定，无法加入', biz_exception_1.BizCode.ORDER_STATE);
        const members = team.memberWorkerIds ?? [];
        if (members.includes(workerId) || team.leaderWorkerId === workerId) {
            throw new biz_exception_1.BizException('你已在团队中', biz_exception_1.BizCode.FORBIDDEN);
        }
        team.memberWorkerIds = [...members, workerId];
        await this.teams.save(team);
        return { teamId, members: team.memberWorkerIds };
    }
    async lock(teamId) {
        const team = await this.teams.findOne({ where: { id: teamId } });
        if (!team)
            throw new biz_exception_1.BizException('团队不存在', biz_exception_1.BizCode.NOT_FOUND);
        if ((team.memberWorkerIds ?? []).length === 0) {
            throw new biz_exception_1.BizException('团队尚无队员，不能锁定', biz_exception_1.BizCode.ORDER_STATE);
        }
        team.status = 2;
        team.lockedAt = new Date();
        await this.teams.save(team);
        return { teamId, status: team.status };
    }
    async detail(teamId) {
        const team = await this.teams.findOne({ where: { id: teamId } });
        if (!team)
            throw new biz_exception_1.BizException('团队不存在', biz_exception_1.BizCode.NOT_FOUND);
        return team;
    }
};
exports.TeamsService = TeamsService;
exports.TeamsService = TeamsService = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, typeorm_1.InjectRepository)(team_entity_1.Team)),
    __metadata("design:paramtypes", [typeorm_2.Repository])
], TeamsService);
//# sourceMappingURL=teams.service.js.map