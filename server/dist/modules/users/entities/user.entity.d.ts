import { UserRole, UserStatus } from '../../../common/constants';
export declare class User {
    id: number;
    username: string | null;
    openid: string | null;
    unionid: string | null;
    phone: string | null;
    phoneHash: string | null;
    passwordHash: string | null;
    nickname: string;
    avatar: string | null;
    roles: UserRole[];
    status: UserStatus;
    lastLoginAt: Date | null;
    inviteCode: string | null;
    createdAt: Date;
    updatedAt: Date;
}
