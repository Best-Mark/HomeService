import { Request } from 'express';
import { AuthService } from './auth.service';
import { AdminLoginDto, BindPhoneDto, PhoneLoginDto, WxLoginDto } from './dto/auth.dto';
interface AuthedRequest extends Request {
    user: {
        id: number;
    };
}
export declare class AuthController {
    private readonly auth;
    constructor(auth: AuthService);
    wxLogin(dto: WxLoginDto): Promise<{
        accessToken: string;
        expiresIn: string;
        user: {
            id: number;
            nickname: string;
            avatar: string;
            roles: import("../../common/constants").UserRole[];
            hasPhone: boolean;
        };
    }>;
    phoneLogin(dto: PhoneLoginDto): Promise<{
        accessToken: string;
        expiresIn: string;
        user: {
            id: number;
            nickname: string;
            avatar: string;
            roles: import("../../common/constants").UserRole[];
            hasPhone: boolean;
        };
    }>;
    adminLogin(dto: AdminLoginDto): Promise<{
        accessToken: string;
        expiresIn: string;
        user: {
            id: number;
            nickname: string;
            avatar: string;
            roles: import("../../common/constants").UserRole[];
            hasPhone: boolean;
        };
    }>;
    bindPhone(req: AuthedRequest, dto: BindPhoneDto): Promise<{
        bound: boolean;
    }>;
    me(req: AuthedRequest): {
        userId: number;
    };
}
export {};
