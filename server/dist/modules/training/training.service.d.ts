import { Repository } from 'typeorm';
import { ConfigService } from '@nestjs/config';
import { Certificate } from './entities/certificate.entity';
export interface IssueCertificateDto {
    institutionId: number;
    traineeName: string;
    traineePhone: string;
    score: number;
    issuedAt: string;
}
export declare class TrainingService {
    private readonly certificates;
    private readonly config;
    constructor(certificates: Repository<Certificate>, config: ConfigService);
    issue(dto: IssueCertificateDto): Promise<{
        code: string;
        reused: boolean;
    }>;
    verifyForRegistration(code: string, phone: string): Promise<{
        code: string;
        traineeName: string;
        score: number;
        issuedAt: string;
    }>;
    consume(code: string, workerId: number): Promise<{
        consumed: boolean;
    }>;
    listByInstitution(institutionId: number): Promise<Certificate[]>;
}
