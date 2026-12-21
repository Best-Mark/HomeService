import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { BizException, BizCode } from '../../common/responses/biz.exception';
import { Company } from './entities/company.entity';

@Injectable()
export class CompaniesService {
  constructor(@InjectRepository(Company) private readonly companies: Repository<Company>) {}

  async createOrUpdate(userId: number, dto: { name: string; licenseNo?: string; licenseImage?: string; billingCycle?: number }) {
    let company = await this.companies.findOne({ where: { userId } });
    if (!company) {
      company = this.companies.create({ userId, verified: 0, creditLimit: '0', ...dto });
    } else {
      Object.assign(company, dto);
      company.verified = 0; // 资料变更需重新审核
    }
    await this.companies.save(company);
    return company;
  }

  async mine(userId: number) {
    const company = await this.companies.findOne({ where: { userId } });
    if (!company) throw new BizException('尚未提交企业认证', BizCode.NOT_FOUND);
    return company;
  }

  async approve(id: number, verified: number) {
    const company = await this.companies.findOne({ where: { id } });
    if (!company) throw new BizException('企业不存在', BizCode.NOT_FOUND);
    company.verified = verified;
    await this.companies.save(company);
    return { id, verified };
  }

  async list() {
    return this.companies.find({ order: { createdAt: 'DESC' } });
  }
}
