import { ConfigService } from '@nestjs/config';
export type IdentitySide = 'front' | 'back';
export interface IdentityOcrResult {
    name: string;
    idCard: string;
    message: string;
}
export declare class IdentityAssistService {
    private readonly config;
    private readonly logger;
    private readonly secret;
    private readonly photoDir;
    constructor(config: ConfigService);
    private sha256;
    private hmac;
    private signToken;
    private verifyToken;
    private photoPath;
    savePhoto(userId: number, side: IdentitySide, buffer: Buffer, mimetype: string): {
        token: string;
        side: IdentitySide;
        size: number;
    };
    readPhoto(userId: number, token: string, side: IdentitySide): {
        buffer: Buffer;
        mimetype: string;
    };
    recognize(userId: number, token: string, side: IdentitySide): Promise<IdentityOcrResult>;
}
