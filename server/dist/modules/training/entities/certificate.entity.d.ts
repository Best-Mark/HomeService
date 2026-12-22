import { CertificateStatus } from '../../../common/constants';
export declare class Certificate {
    id: number;
    code: string;
    batchNo: string | null;
    institutionId: number;
    skills: string[] | null;
    traineeName: string;
    traineePhoneHash: string | null;
    score: string;
    issuedAt: string;
    status: CertificateStatus;
    verifiedWorkerId: number | null;
    verifiedAt: Date | null;
    createdAt: Date;
    updatedAt: Date;
}
