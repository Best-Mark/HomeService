import { Request } from 'express';
import { CompaniesService } from './companies.service';
interface AuthedRequest extends Request {
    user: {
        id: number;
    };
}
declare class CompanyDto {
    name: string;
    licenseNo?: string;
    licenseImage?: string;
    billingCycle?: number;
}
export declare class CompaniesController {
    private readonly companies;
    constructor(companies: CompaniesService);
    verify(req: AuthedRequest, dto: CompanyDto): Promise<import("./entities/company.entity").Company>;
    mine(req: AuthedRequest): Promise<import("./entities/company.entity").Company>;
    list(): Promise<import("./entities/company.entity").Company[]>;
    approve(id: number, body: {
        verified: number;
    }): Promise<{
        id: number;
        verified: number;
    }>;
}
export {};
