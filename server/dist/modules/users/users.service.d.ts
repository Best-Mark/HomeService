import { ConfigService } from '@nestjs/config';
import { Repository } from 'typeorm';
import { OrderStatus, OrderType, UserRole, UserStatus, WorkerStatus } from '../../common/constants';
import { SystemConfig } from './entities/system-config.entity';
import { User } from './entities/user.entity';
export declare class UsersService {
    private readonly users;
    private readonly configs;
    private readonly config;
    constructor(users: Repository<User>, configs: Repository<SystemConfig>, config: ConfigService);
    me(userId: number): Promise<{
        id: number;
        nickname: string;
        avatar: string;
        phone: string;
        roles: UserRole[];
        status: UserStatus;
        inviteCode: string;
        createdAt: Date;
    }>;
    updateProfile(userId: number, patch: {
        nickname?: string;
        avatar?: string;
    }): Promise<{
        id: number;
        nickname: string;
        avatar: string;
        phone: string;
        roles: UserRole[];
        status: UserStatus;
        inviteCode: string;
        createdAt: Date;
    }>;
    applyRole(userId: number, role: UserRole, extra: {
        companyName?: string;
    }): Promise<{
        roles: UserRole[];
        companyName: string;
    }>;
    bindPhone(userId: number, phone: string, code: string): Promise<{
        bound: boolean;
    }>;
    meta(): {
        userRoles: typeof UserRole;
        userStatus: typeof UserStatus;
        workerStatus: typeof WorkerStatus;
        orderType: typeof OrderType;
        orderStatus: typeof OrderStatus;
        orderStatusLabel: Record<number, string>;
    };
    ensureAdmin(): Promise<void>;
    ensureSeedConfigs(): Promise<void>;
    getConfig(key: string, fallback?: string): Promise<string>;
    setConfig(key: string, value: string): Promise<{
        key: string;
        value: string;
    }>;
}
