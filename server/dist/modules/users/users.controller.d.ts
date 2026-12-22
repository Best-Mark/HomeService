import { Request } from 'express';
import { UserRole } from '../../common/constants';
import { ApplyRoleDto, SaveServiceTypesDto, SetConfigDto, UpdateProfileDto } from './dto/user.dto';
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
        roles: UserRole[];
        status: import("../../common/constants").UserStatus;
        inviteCode: string;
        createdAt: Date;
    }>;
    update(req: AuthedRequest, dto: UpdateProfileDto): Promise<{
        id: number;
        nickname: string;
        avatar: string;
        phone: string;
        roles: UserRole[];
        status: import("../../common/constants").UserStatus;
        inviteCode: string;
        createdAt: Date;
    }>;
    applyRole(req: AuthedRequest, dto: ApplyRoleDto): Promise<{
        roles: UserRole[];
        companyName: string;
    }>;
    meta(): Promise<{
        userRoles: typeof UserRole;
        userStatus: typeof import("../../common/constants").UserStatus;
        workerStatus: typeof import("../../common/constants").WorkerStatus;
        orderType: typeof import("../../common/constants").OrderType;
        orderStatus: typeof import("../../common/constants").OrderStatus;
        orderStatusLabel: Record<number, string>;
        settlementStatus: typeof import("../../common/constants").SettlementStatus;
        settlementStatusLabel: Record<number, string>;
        serviceTypes: import("../../common/constants").ServiceTypeItem[];
    }>;
    getConfig(key: string): Promise<string>;
    setConfig(dto: SetConfigDto): Promise<{
        key: string;
        value: string;
    }>;
    institutions(): Promise<{
        id: number;
        nickname: string;
        username: string;
        phone: string;
        status: import("../../common/constants").UserStatus;
    }[]>;
    serviceTypes(): Promise<import("../../common/constants").ManagedServiceTypeItem[]>;
    saveServiceTypes(dto: SaveServiceTypesDto): Promise<{
        total: number;
        enabled: number;
    }>;
}
export {};
