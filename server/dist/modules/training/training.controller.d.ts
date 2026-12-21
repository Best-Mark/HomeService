import { Request } from 'express';
import { TrainingService } from './training.service';
declare class IssueCertificateDtoInput {
    institutionId: number;
    traineeName: string;
    traineePhone: string;
    score: number;
    issuedAt: string;
}
declare class VerifyDto {
    code: string;
    phone: string;
}
interface AuthedRequest extends Request {
    user: {
        id: number;
        roles: string[];
    };
}
export declare class TrainingController {
    private readonly training;
    constructor(training: TrainingService);
    issue(req: AuthedRequest, dto: IssueCertificateDtoInput): Promise<{
        code: string;
        reused: boolean;
    }>;
    verify(dto: VerifyDto): Promise<{
        code: string;
        traineeName: string;
        score: number;
        issuedAt: string;
    }>;
    mine(req: AuthedRequest): Promise<import("./entities/certificate.entity").Certificate[]>;
}
export {};
