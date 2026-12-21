import { Request } from 'express';
import { ApplyRoleDto, SetConfigDto, UpdateProfileDto } from './dto/user.dto';
import { UsersService } from './users.service';
interface AuthedRequest extends Request {
    user: {
        id: number;
    };
}
export declare class UsersController {
    private readonly users;
    constructor(users: UsersService);
    me(req: AuthedRequest): Promise<{
        id: number;
        nickname: string;
        avatar: string;
        phone: string;
        roles: import("../../common/constants").UserRole[];
        status: import("../../common/constants").UserStatus;
        inviteCode: string;
        createdAt: Date;
    }>;
    update(req: AuthedRequest, dto: UpdateProfileDto): Promise<{
        id: number;
        nickname: string;
        avatar: string;
        phone: string;
        roles: import("../../common/constants").UserRole[];
        status: import("../../common/constants").UserStatus;
        inviteCode: string;
        createdAt: Date;
    }>;
    applyRole(req: AuthedRequest, dto: ApplyRoleDto): Promise<{
        roles: import("../../common/constants").UserRole[];
        companyName: string;
    }>;
    meta(): {
        userRoles: typeof import("../../common/constants").UserRole;
        userStatus: typeof import("../../common/constants").UserStatus;
        workerStatus: typeof import("../../common/constants").WorkerStatus;
        orderType: typeof import("../../common/constants").OrderType;
        orderStatus: typeof import("../../common/constants").OrderStatus;
        orderStatusLabel: Record<number, string>;
    };
    getConfig(key: string): Promise<string>;
    setConfig(dto: SetConfigDto): Promise<{
        key: string;
        value: string;
    }>;
}
export {};
