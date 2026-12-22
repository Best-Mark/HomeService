import { UserRole } from '../../../common/constants';
export declare class UpdateProfileDto {
    nickname?: string;
    avatar?: string;
}
export declare class ApplyRoleDto {
    role: UserRole;
    companyName?: string;
}
export declare class SetConfigDto {
    key: string;
    value: string;
}
export declare class ServiceTypeItemDto {
    key: string;
    name: string;
    icon?: string;
    desc?: string;
    group?: string;
    enabled?: boolean;
    sort?: number;
}
export declare class SaveServiceTypesDto {
    items: ServiceTypeItemDto[];
}
