import { Repository } from 'typeorm';
import { Company } from './entities/company.entity';
export declare class CompaniesService {
    private readonly companies;
    constructor(companies: Repository<Company>);
    createOrUpdate(userId: number, dto: {
        name: string;
        licenseNo?: string;
        licenseImage?: string;
        billingCycle?: number;
    }): Promise<Company>;
    mine(userId: number): Promise<Company>;
    approve(id: number, verified: number): Promise<{
        id: number;
        verified: number;
    }>;
    list(): Promise<Company[]>;
}
