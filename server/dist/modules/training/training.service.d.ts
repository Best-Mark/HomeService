import { ConfigService } from '@nestjs/config';
import { Repository } from 'typeorm';
import { CertificateStatus } from '../../common/constants';
import { UsersService } from '../users/users.service';
import { Certificate } from './entities/certificate.entity';
export interface IssueCertificateDto {
    institutionId: number;
    traineeName: string;
    traineePhone: string;
    score: number;
    issuedAt: string;
    skills?: string[];
}
export interface IssueBatchDto {
    institutionId: number;
    skills: string[];
    count: number;
    score?: number;
    issuedAt?: string;
    traineeName?: string;
    traineePhone?: string;
}
export interface CertificateQuery {
    institutionId?: number;
    batchNo?: string;
    status?: CertificateStatus;
    limit?: number;
}
export declare class TrainingService {
    private readonly certificates;
    private readonly config;
    private readonly users;
    constructor(certificates: Repository<Certificate>, config: ConfigService, users: UsersService);
    private normalizeSkills;
    private assertSkillsAllowed;
    issue(dto: IssueCertificateDto): Promise<{
        code: string;
        reused: boolean;
    }>;
    issueBatch(dto: IssueBatchDto): Promise<{
        batchNo: string;
        count: number;
        codes: string[];
        skills: string[];
    }>;
    verifyForRegistration(code: string, phone: string): Promise<{
        code: string;
        traineeName: string;
        score: number;
        issuedAt: string;
        skills: string[];
    }>;
    certificateByCode(code: string): Promise<Certificate>;
    skillsOfWorker(workerId: number): Promise<string[]>;
    consume(code: string, workerId: number): Promise<{
        consumed: boolean;
    }>;
    revoke(id: number, institutionId?: number): Promise<{
        id: number;
        revoked: boolean;
    }>;
    listByInstitution(institutionId: number): Promise<Certificate[]>;
    adminList(query: CertificateQuery): Promise<Certificate[]>;
}
