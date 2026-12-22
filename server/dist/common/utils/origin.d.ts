import type { Request } from 'express';
export declare function requestOrigin(req: Request): string;
export declare function requestUrl(req: Request, path: string): string;
