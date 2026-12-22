export declare function hashPassword(password: string): string;
export declare function verifyPassword(password: string, stored: string): boolean;
export declare function hmac(value: string, secret: string): string;
export declare function encryptSensitive(plain: string, secret: string): string;
export declare function decryptSensitive(stored: string, secret: string): string;
export declare function maskIdCard(plain: string): string;
