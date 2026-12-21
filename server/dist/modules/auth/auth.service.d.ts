import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { Repository } from 'typeorm';
import { UserRole } from '../../common/constants';
import { hashPassword } from '../../common/utils/crypto';
import { User } from '../users/entities/user.entity';
export declare class AuthService {
    private readonly users;
    private readonly jwt;
    private readonly config;
    private readonly logger;
    constructor(users: Repository<User>, jwt: JwtService, config: ConfigService);
    wxLogin(code: string, app?: string, nickname?: string, avatar?: string): Promise<{
        accessToken: string;
        expiresIn: string;
        user: {
            id: number;
            nickname: string;
            avatar: string;
            roles: UserRole[];
            hasPhone: boolean;
        };
    }>;
    phoneLogin(phone: string, code: string): Promise<{
        accessToken: string;
        expiresIn: string;
        user: {
            id: number;
            nickname: string;
            avatar: string;
            roles: UserRole[];
            hasPhone: boolean;
        };
    }>;
    adminLogin(username: string, password: string): Promise<{
        accessToken: string;
        expiresIn: string;
        user: {
            id: number;
            nickname: string;
            avatar: string;
            roles: UserRole[];
            hasPhone: boolean;
        };
    }>;
    bindPhone(userId: number, phone: string, code: string): Promise<{
        bound: boolean;
    }>;
    sign(user: User): {
        accessToken: string;
        expiresIn: string;
        user: {
            id: number;
            nickname: string;
            avatar: string;
            roles: UserRole[];
            hasPhone: boolean;
        };
    };
    hashPassword: typeof hashPassword;
}
