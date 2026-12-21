import { ConfigService } from '@nestjs/config';
export declare class UploadController {
    private readonly config;
    constructor(config: ConfigService);
    upload(file: {
        originalname: string;
        buffer: Buffer;
        mimetype: string;
    } | undefined): {
        url: any;
        error: string;
        filename?: undefined;
        size?: undefined;
    } | {
        url: string;
        filename: string;
        size: number;
        error?: undefined;
    };
}
