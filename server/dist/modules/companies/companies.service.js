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
exports.CompaniesService = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const typeorm_2 = require("typeorm");
const biz_exception_1 = require("../../common/responses/biz.exception");
const company_entity_1 = require("./entities/company.entity");
let CompaniesService = class CompaniesService {
    companies;
    constructor(companies) {
        this.companies = companies;
    }
    async createOrUpdate(userId, dto) {
        let company = await this.companies.findOne({ where: { userId } });
        if (!company) {
            company = this.companies.create({ userId, verified: 0, creditLimit: '0', ...dto });
        }
        else {
            Object.assign(company, dto);
            company.verified = 0;
        }
        await this.companies.save(company);
        return company;
    }
    async mine(userId) {
        const company = await this.companies.findOne({ where: { userId } });
        if (!company)
            throw new biz_exception_1.BizException('尚未提交企业认证', biz_exception_1.BizCode.NOT_FOUND);
        return company;
    }
    async approve(id, verified) {
        const company = await this.companies.findOne({ where: { id } });
        if (!company)
            throw new biz_exception_1.BizException('企业不存在', biz_exception_1.BizCode.NOT_FOUND);
        company.verified = verified;
        await this.companies.save(company);
        return { id, verified };
    }
    async list() {
        return this.companies.find({ order: { createdAt: 'DESC' } });
    }
};
exports.CompaniesService = CompaniesService;
exports.CompaniesService = CompaniesService = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, typeorm_1.InjectRepository)(company_entity_1.Company)),
    __metadata("design:paramtypes", [typeorm_2.Repository])
], CompaniesService);
//# sourceMappingURL=companies.service.js.map