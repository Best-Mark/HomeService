import { Request } from 'express';
import { CertificateStatus, UserRole } from '../../common/constants';
import { TrainingService } from './training.service';
declare class IssueCertificateDtoInput {
    institutionId: number;
    traineeName: string;
    traineePhone: string;
    score: number;
    issuedAt: string;
    skills: string[];
}
declare class BatchIssueDtoInput {
    institutionId?: number;
    skills: string[];
    count: number;
    score?: number;
    issuedAt?: string;
    traineeName?: string;
    traineePhone?: string;
}
declare class VerifyDto {
    code: string;
    phone: string;
}
declare class CertificateListQuery {
    institutionId?: number;
    batchNo?: string;
    status?: CertificateStatus;
    limit?: number;
}
interface AuthedRequest extends Request {
    user: {
        id: number;
        roles: UserRole[];
    };
}
export declare class TrainingController {
    private readonly training;
    constructor(training: TrainingService);
    issue(req: AuthedRequest, dto: IssueCertificateDtoInput): Promise<{
        code: string;
        reused: boolean;
    }>;
    issueBatch(req: AuthedRequest, dto: BatchIssueDtoInput): Promise<{
        batchNo: string;
        count: number;
        codes: string[];
        skills: string[];
    }>;
    verify(dto: VerifyDto): Promise<{
        code: string;
        traineeName: string;
        score: number;
        issuedAt: string;
        skills: string[];
    }>;
    mine(req: AuthedRequest): Promise<import("./entities/certificate.entity").Certificate[]>;
    list(query: CertificateListQuery): Promise<import("./entities/certificate.entity").Certificate[]>;
    revoke(req: AuthedRequest, id: number): Promise<{
        id: number;
        revoked: boolean;
    }>;
}
export {};
